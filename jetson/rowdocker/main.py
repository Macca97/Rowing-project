from ultralytics import YOLO
from ultralytics.utils.plotting import Annotator, colors
from ultralytics.utils.checks import check_imshow, check_requirements
from ultralytics.utils import LOGGER

check_requirements("shapely>=2.0.0")
from shapely.geometry import LineString, Point, Polygon
from shapely.prepared import prep

# from ultralytics.solutions import ai_gym
import argparse
import cv2
import datetime
import json
import numpy as np
import os
import queue
import requests
# import supervision as sv
import threading
import time
import uuid

from collections import defaultdict
from decimal import Decimal

# from backend.threaded_dynamo_handler import ThreadedDynamoHandler


# Define YOLO pose keypoint connections for a simplified stick figure
KEYPOINT_CONNECTIONS = [
    [0, 6],   # head to right shoulder
    [0, 5],   # head to left shoulder

    [6, 8],   # right shoulder to right elbow
    [8, 10],  # right elbow to right wrist
    [5, 7],   # left shoulder to left elbow
    [7, 9],  # left elbow to left wrist

    [12, 14], # right hip to right knee
    [14, 16], # right knee to right ankle
    [11, 13], # left hip to left knee
    [13, 15], # left knee to left ankle
]

# To add output api url from RowFormDataStack 
DYNAMO_UPLOAD_API_URL = os.environ.get("DYNAMO_UPLOAD_API_URL", "")
BATCH_SIZE = 6  # Upload every 5 frames

class AsyncBatchUploader:
    def __init__(self, api_url, batch_size=5, skip_frames=1, timeout_seconds=2.0):
        self.api_url = api_url
        self.batch_size = batch_size
        self.skip_frames = skip_frames
        self.timeout_seconds = timeout_seconds
        self.data_queue = queue.Queue()
        self.batch = []
        self.frame_counter = 0
        self.last_data_time = time.time()
        self.thread = threading.Thread(target=self._worker, daemon=True)
        self.running = True
        self.thread.start()
    
    def add_data(self, data):
        """Add data to the batch queue, skipping frames based on counter"""
        self.frame_counter += 1
        if self.frame_counter % (self.skip_frames + 1) == 0:
            self.data_queue.put(data)
            self.last_data_time = time.time()
    
    def _worker(self):
        """Background thread that processes the queue"""
        while self.running:
            try:
                # Get data with timeout to allow checking running flag
                data = self.data_queue.get(timeout=0.5)
                self.batch.append(data)
                self.last_data_time = time.time()
                
                # If batch is full, upload
                if len(self.batch) >= self.batch_size:
                    self._upload_batch()
                
                self.data_queue.task_done()
            except queue.Empty:
                # Check if we should upload due to timeout
                if self.batch and time.time() - self.last_data_time >= self.timeout_seconds:
                    print(f"Uploading batch due to {self.timeout_seconds}s timeout")
                    self._upload_batch()
                continue
            except Exception as e:
                print(f"⚠️ Error in uploader worker: {str(e)}")
                time.sleep(0.5)
    
    def _upload_batch(self):
        """Upload the current batch to the API"""
        if not self.batch:
            return
            
        try:
            # Print batch data for debugging
            print(f"Uploading batch with {len(self.batch)} items")
            
            # Send all items as a batch
            response = requests.put(
                self.api_url,
                json=self.batch,  # Send as batch
                headers={"Content-Type": "application/json"}
            )
            if response.status_code != 200:
                print(f"⚠️ API Error: {response.status_code} - {response.text}")
            else:
                print(f"✅ Uploaded batch successfully")
        except Exception as e:
            print(f"⚠️ API Upload Error: {str(e)}")
        
        # Clear the batch regardless of success/failure
        self.batch = []
    
    def shutdown(self):
        """Shutdown the worker thread"""
        self.running = False
        if self.thread.is_alive():
            self.thread.join(timeout=5.0)


class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, float):
            return Decimal(str(obj))
        return super(DecimalEncoder, self).default(obj)


class BaseSolution:
    """
    A base class for managing Ultralytics Solutions.

    This class provides core functionality for various Ultralytics Solutions, including model loading, object tracking,
    and region initialization.

    Attributes:
        LineString (shapely.geometry.LineString): Class for creating line string geometries.
        Polygon (shapely.geometry.Polygon): Class for creating polygon geometries.
        Point (shapely.geometry.Point): Class for creating point geometries.
        CFG (Dict): Configuration dictionary loaded from a YAML file and updated with kwargs.
        region (List[Tuple[int, int]]): List of coordinate tuples defining a region of interest.
        line_width (int): Width of lines used in visualizations.
        model (ultralytics.YOLO): Loaded YOLO model instance.
        names (Dict[int, str]): Dictionary mapping class indices to class names.
        env_check (bool): Flag indicating whether the environment supports image display.
        track_history (collections.defaultdict): Dictionary to store tracking history for each object.

    Methods:
        extract_tracks: Apply object tracking and extract tracks from an input image.
        store_tracking_history: Store object tracking history for a given track ID and bounding box.
        initialize_region: Initialize the counting region and line segment based on configuration.
        display_output: Display the results of processing, including showing frames or saving results.

    Examples:
        >>> solution = BaseSolution(model="yolo11n.pt", region=[(0, 0), (100, 0), (100, 100), (0, 100)])
        >>> solution.initialize_region()
        >>> image = cv2.imread("image.jpg")
        >>> solution.extract_tracks(image)
        >>> solution.display_output(image)
    """

    def __init__(self, **kwargs):
        """
        Initializes the `BaseSolution` class with configuration settings and the YOLO model for Ultralytics solutions.

        IS_CLI (optional): Enables CLI mode if set.
        """
        check_requirements("shapely>=2.0.0")
        from shapely.geometry import LineString, Point, Polygon
        from shapely.prepared import prep

        self.LineString = LineString
        self.Polygon = Polygon
        self.Point = Point
        self.prep = prep
        
        # Apply default config with override support
        self.CFG = {
            "region": [(20, 400), (1080, 400), (1080, 360), (20, 360)],
            "line_width": 2,
            "model": "yolov8n-pose.pt",
            "show": True,
            "classes": None,
            "verbose": False,
            "iou": 0.5,
            "conf": 0.25,
            "device": "0",
            "max_det": 1000,
            "half": False,
            "tracker": "bytetrack.yaml",
            **kwargs
    	}

        self.annotator = None  # Initialize annotator
        self.tracks = None
        self.track_data = None
        self.boxes = []
        self.clss = []
        self.track_ids = []
        self.track_line = None
        self.r_s = None

        # # Load config and update with args
        # DEFAULT_SOL_DICT.update(kwargs)
        # DEFAULT_CFG_DICT.update(kwargs)
        # self.CFG = {**DEFAULT_SOL_DICT, **DEFAULT_CFG_DICT}
        # LOGGER.info(f"Ultralytics Solutions: ✅ {DEFAULT_SOL_DICT}")

        self.region = self.CFG["region"]  # Store region data for other classes usage
        self.line_width = (
            self.CFG["line_width"] if self.CFG["line_width"] is not None else 2
        )  # Store line_width for usage

        # Load Model and store classes names
        if self.CFG["model"] is None:
            # Use engine file if available for Jetson, else fallback to PyTorch model
            # Example: 'yolov8n-pose.engine' or default 'yolo11n.pt'
            # Here, keeping existing model path for compatibility
            self.CFG["model"] = "yolo11n.pt"
        self.model = YOLO(self.CFG["model"])
        self.names = self.model.names

        self.track_add_args = {  # Tracker additional arguments for advance configuration
            k: self.CFG[k]
            for k in ["verbose", "iou", "conf", "device", "max_det", "half", "tracker"]
        }

        # Initialize environment and region setup
        self.env_check = check_imshow(warn=True)
        self.track_history = defaultdict(list)

    def extract_tracks(self, im0):
        """
        Applies object tracking and extracts tracks from an input image or frame.

        Args:
            im0 (ndarray): The input image or frame.

        Examples:
            >>> solution = BaseSolution()
            >>> frame = cv2.imread("path/to/image.jpg")
            >>> solution.extract_tracks(frame)
        """
        self.tracks = self.model.track(
            source=im0, persist=True, classes=self.CFG["classes"], **self.track_add_args
        )

        # Extract tracks for OBB or object detection
        self.track_data = self.tracks[0].obb or self.tracks[0].boxes

        if self.track_data and self.track_data.id is not None:
            self.boxes = self.track_data.xyxy.cpu()
            self.clss = self.track_data.cls.cpu().tolist()
            self.track_ids = self.track_data.id.int().cpu().tolist()
        else:
            # Only log warning every 5 seconds
            current_time = time.time()
            if not hasattr(self, "last_no_tracks_warning") or current_time - self.last_no_tracks_warning >= 5.0:
                LOGGER.warning("WARNING ⚠️ no tracks found!")
                self.last_no_tracks_warning = current_time
            self.boxes, self.clss, self.track_ids = [], [], []

        # Stream the frame over UDP in H264 format
        # out.write(im0)
    def store_tracking_history(self, track_id, box):
        """
        Stores the tracking history of an object.

        This method updates the tracking history for a given object by appending the center point of its
        bounding box to the track line. It maintains a maximum of 30 points in the tracking history.

        Args:
            track_id (int): The unique identifier for the tracked object.
            box (List[float]): The bounding box coordinates of the object in the format [x1, y1, x2, y2].

        Examples:
            >>> solution = BaseSolution()
            >>> solution.store_tracking_history(1, [100, 200, 300, 400])
        """
        # Store tracking history
        self.track_line = self.track_history[track_id]
        self.track_line.append(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2))
        if len(self.track_line) > 30:
            self.track_line.pop(0)

    def initialize_region(self):
        """Initialize the counting region and line segment based on configuration settings."""
        if self.region is None:
            self.region = [(20, 400), (1080, 400), (1080, 360), (20, 360)]
        self.r_s = (
            self.Polygon(self.region)
            if len(self.region) >= 3
            else self.LineString(self.region)
        )  # region or line

    def display_output(self, im0):
        """
        Display the results of the processing, which could involve showing frames, printing counts, or saving results.

        This method is responsible for visualizing the output of the object detection and tracking process. It displays
        the processed frame with annotations, and allows for user interaction to close the display.

        Args:
            im0 (numpy.ndarray): The input image or frame that has been processed and annotated.

        Examples:
            >>> solution = BaseSolution()
            >>> frame = cv2.imread("path/to/image.jpg")
            >>> solution.display_output(frame)

        Notes:
            - This method will only display output if the 'show' configuration is set to True and the environment
              supports image display.
            - The display can be closed by pressing the 'q' key.
        """
        # Draw stick figure keypoints and connections for only the locked-on person
        if self.track_data is not None and hasattr(self.track_data, "keypoints"):
            for idx, kpts_tensor in enumerate(self.keypoints_data.data):
                # Only draw for the locked-on person
                if idx >= len(self.track_ids) or self.track_ids[idx] != getattr(self, "locked_person_id", None):
                    continue
                kpts = kpts_tensor.cpu().numpy()

                
                def get_point(kpts, i):
                    try:
                        return (kpts[i][0], kpts[i][1]) if kpts[i][2] > 0.3 else None
                    except IndexError:
                        return None

                def calc_angle(a, b, c):
                    if None in (a, b, c):
                        return None
                    
                    try: 
                        ab = np.array(a) - np.array(b)
                        cb = np.array(c) - np.array(b)
                        cosine = np.dot(ab, cb) / (np.linalg.norm(ab) * np.linalg.norm(cb))
                        return np.degrees(np.arccos(np.clip(cosine, -1.0, 1.0)))
                    except Exception as e:
                        print(f"Error in angle calculation: {str(e)}")
                        return None

                def draw_angle_label(center, angle):
                    if center and angle is not None:
                        x, y = int(center[0]), int(center[1])
                        cv2.putText(im0, f"{int(angle)}°", (x + 10, y - 10),
                                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 2)

                # Calculate and draw angles for both elbows and knees
                right_shoulder = get_point(kpts, 6)
                right_elbow = get_point(kpts, 8)
                right_wrist = get_point(kpts, 10)
                elbow_angle_right = calc_angle(right_shoulder, right_elbow, right_wrist)
                draw_angle_label(right_elbow, elbow_angle_right, right_shoulder, right_elbow, right_wrist)

                left_shoulder = get_point(kpts, 5)
                left_elbow = get_point(kpts, 7)
                left_wrist = get_point(kpts, 9)
                elbow_angle_left = calc_angle(left_shoulder, left_elbow, left_wrist)
                draw_angle_label(left_elbow, elbow_angle_left, left_shoulder, left_elbow, left_wrist)

                right_hip = get_point(kpts, 12)
                right_knee = get_point(kpts, 14)
                right_ankle = get_point(kpts, 16)
                knee_angle_right = calc_angle(right_hip, right_knee, right_ankle)
                draw_angle_label(right_knee, knee_angle_right, right_hip, right_knee, right_ankle)

                left_hip = get_point(kpts, 11)
                left_knee = get_point(kpts, 13)
                left_ankle = get_point(kpts, 15)
                knee_angle_left = calc_angle(left_hip, left_knee, left_ankle)
                draw_angle_label(left_knee, knee_angle_left, left_hip, left_knee, left_ankle)


                if kpts.ndim == 1:
                    kpts = kpts.reshape(-1, 3)

                USED_KEYPOINTS = {0, 1, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17}
                for i in range(kpts.shape[0]):
                    x, y, conf = kpts[i]
                    if conf > 0.3 and i in USED_KEYPOINTS:
                        cv2.circle(im0, (int(x), int(y)), 4, (0, 255, 0), -1)

                # Create a virtual sternum point as the midpoint between shoulders
                left_shoulder = kpts[5] if kpts[5][2] > 0.3 else None
                right_shoulder = kpts[6] if kpts[6][2] > 0.3 else None
                sternum = None
                if left_shoulder is not None and right_shoulder is not None:
                    sternum_x = (left_shoulder[0] + right_shoulder[0]) / 2
                    sternum_y = (left_shoulder[1] + right_shoulder[1]) / 2
                    sternum = (sternum_x, sternum_y, 1.0)
                    cv2.circle(im0, (int(sternum_x), int(sternum_y)), 4, (0, 255, 0), -1)
                    # Create a virtual back_midpoint between nose and hips
                    nose = kpts[0] if kpts[0][2] > 0.3 else None
                    left_hip = kpts[11] if kpts[11][2] > 0.3 else None
                    right_hip = kpts[12] if kpts[12][2] > 0.3 else None
                    back_midpoint = None
                    if nose is not None and left_hip is not None and right_hip is not None:
                        hip_center_x = (left_hip[0] + right_hip[0]) / 2
                        hip_center_y = (left_hip[1] + right_hip[1]) / 2
                        back_midpoint_x = (nose[0] + hip_center_x) / 2
                        back_midpoint_y = (nose[1] + hip_center_y) / 2
                        back_midpoint = (back_midpoint_x, back_midpoint_y, 1.0)
                        cv2.circle(im0, (int(back_midpoint_x), int(back_midpoint_y)), 4, (255, 255, 0), -1)

                # Filter out connections with undefined or low confidence keypoints and avoid drawing near (0,0)
                for pt1_idx, pt2_idx in KEYPOINT_CONNECTIONS:
                    if pt1_idx >= len(kpts) or pt2_idx >= len(kpts):
                        continue
                    x1, y1, c1 = kpts[pt1_idx]
                    x2, y2, c2 = kpts[pt2_idx]
                    
                    if (
                        c1 > 0.3 and c2 > 0.3 and
                        x1 > 1 and y1 > 1 and x2 > 1 and y2 > 1
                    ):
                        cv2.line(im0, (int(x1), int(y1)), (int(x2), int(y2)), (255, 0, 0), 2)

                if sternum is not None:
                    nose = kpts[0]
                    if nose is not None and nose[2] > 0.3:
                        cv2.line(im0, (int(nose[0]), int(nose[1])), (int(sternum[0]), int(sternum[1])), (255, 0, 0), 2)
                    for hip_idx in [11, 12]:  # Left and right hip
                        hip = kpts[hip_idx]
                        if hip is not None and hip[2] > 0.3:
                            cv2.line(im0, (int(sternum[0]), int(sternum[1])), (int(hip[0]), int(hip[1])), (255, 0, 0), 2)

        # if self.CFG.get("show") and self.env_check:
        #     cv2.imshow("Ultralytics Solutions", im0)
        #     if cv2.waitKey(1) & 0xFF == ord("q"):
        #         return


class RowMonitor(BaseSolution):
    def __init__(self, session: str = None, no_dynamo: bool = False, enable_imshow: bool = False, **kwargs):
        if "model" in kwargs and "-pose" not in kwargs["model"]:
            kwargs["model"] = "yolo11n-pose.engine"
        elif "model" not in kwargs:
            kwargs["model"] = "yolo11n-pose.engine"

        super().__init__(**kwargs)
        self.live_pose_metrics = []
        self.last_stage = None
        self.stroke_count = 0

        self.count = []  # List for counts, necessary where there are multiple objects in frame
        self.angle = []  # List for angle, necessary where there are multiple objects in frame
        self.stage = []  # List for stage, necessary where there are multiple objects in frame
        self.frame_angles = {}
        self.keypoint_data = None
        self.all_angles = []  # Will store tuples of (timestamp, angles)
        self.keypoint_name = None
        self.start_time = None  # To track relative time from start

        # Extract details from CFG single time for usage later
        self.initial_stage = None

        # Data structure to store limb angles with timestamps, limited to 60 frames
        self.limb_angles_data = {}  # { limb_index: [(angle, timestamp), ...] }
        self.max_frames = 60  # Maximum number of frames to store per limb

        # ── rower lock-on tracking attributes ──────────────────────────────
        self.locked_person_id = None
        self.frames_with_metrics = {}
        self.locked_since = None
        self.last_seen_timestamp = time.time()
        self.max_inactive_seconds = 5
        self.frames_required_to_lock = 10

        self.imshow_enabled = enable_imshow
        # Initialize threaded DynamoDB handler
        # self.dynamo_handler = ThreadedDynamoHandler(table_name="RowingFormData") if not no_dynamo else None
        if not no_dynamo:
            print("📥 Initializing DynamoDB handler...")
            self.uploader = AsyncBatchUploader(DYNAMO_UPLOAD_API_URL, BATCH_SIZE)
        else:
            print("🚫 DynamoDB upload disabled.")
            self.uploader = None
        self.session_id = str(uuid.uuid4()) if session is None else session

        self.quality_reading_start = None
        self.has_been_qualified = False
        # ── async sender setup ───────────────────────────────────────────────
        self.send_queue = queue.Queue()
        threading.Thread(target=self._sender_loop, daemon=True).start()

        self.catch_metrics = None
        self.drive_metrics = None

    def set_keypoint_name(self, name):
        self.keypoint_name = name

    def calculate_angles(self):
        # print("📐 Entered calculate_angles")
        if self.keypoints_data is None or not hasattr(self.keypoints_data, "data"):
            print("⚠️ keypoints_data is None or missing data — skipping.")
            return

        now = time.time()
        valid_metrics_by_id = {}

        def get_point(kpts, i):
            try:
                return (kpts[i][0], kpts[i][1]) if kpts[i][2] > 0.3 else None
            except IndexError:
                return None

        def calc_angle(a, b, c):
            if None in (a, b, c):
                return None
            ab = np.array(a) - np.array(b)
            cb = np.array(c) - np.array(b)
            cosine = np.dot(ab, cb) / (np.linalg.norm(ab) * np.linalg.norm(cb))
            return np.degrees(np.arccos(np.clip(cosine, -1.0, 1.0)))

        for idx, kpts_tensor in enumerate(self.keypoints_data.data):
            if idx >= len(self.track_ids):
                continue
            tid = self.track_ids[idx]
            kpts = kpts_tensor.cpu().numpy().reshape(-1, 3)

            # Use left side for row0 (cam0), right side for row1 (cam1)
            if self.session_id == "row0":
                # Left side keypoints
                back_angle = calc_angle(get_point(kpts, 5), get_point(kpts, 11), get_point(kpts, 13))
                knee_angle = calc_angle(get_point(kpts, 11), get_point(kpts, 13), get_point(kpts, 15))
                elbow_angle = calc_angle(get_point(kpts, 5), get_point(kpts, 7), get_point(kpts, 9))
            else:
                # Right side keypoints (default)
                back_angle = calc_angle(get_point(kpts, 6), get_point(kpts, 12), get_point(kpts, 14))
                knee_angle = calc_angle(get_point(kpts, 12), get_point(kpts, 14), get_point(kpts, 16))
                elbow_angle = calc_angle(get_point(kpts, 6), get_point(kpts, 8), get_point(kpts, 10))

            right_shoulder = get_point(kpts, 6)
            left_wrist = get_point(kpts, 9)
            right_wrist = get_point(kpts, 10)

            shoulder_tilt = calc_angle(get_point(kpts, 5), right_shoulder, (right_shoulder[0], right_shoulder[1] - 100)) if right_shoulder else None
            wrist_diff = abs(right_wrist[1] - left_wrist[1]) if left_wrist and right_wrist else None

            metrics = {
                "back_angle": back_angle,
                "knee_angle": knee_angle,
                "elbow_angle": elbow_angle,
                "shoulder_tilt": shoulder_tilt,
                "wrist_diff": wrist_diff
            }

            if all(m is not None for m in metrics.values()):
                self.frames_with_metrics[tid] = self.frames_with_metrics.get(tid, 0) + 1
                valid_metrics_by_id[tid] = metrics

        # Lock onto person
        if self.locked_person_id is None:
            for tid, count in self.frames_with_metrics.items():
                if count >= self.frames_required_to_lock:
                    self.locked_person_id = tid
                    self.locked_since = now
                    print(f"🔒 Locked onto track ID {tid}")

                    # 🔄 Reset metrics for new user
                    self.catch_metrics = None
                    self.drive_metrics = None
                    self.min_knee_angle = float("inf")
                    self.max_knee_angle = float("-inf")
                    break
        else:
            # Update last seen time
            if self.locked_person_id in valid_metrics_by_id:
                self.last_seen_timestamp = now
            elif now - self.last_seen_timestamp > self.max_inactive_seconds:
                print(f"🔓 Unlocking from ID {self.locked_person_id} (disappeared)")
                self.locked_person_id = None
                self.frames_with_metrics.clear()
                return

        if self.locked_person_id not in valid_metrics_by_id:
            # Only log warning every 5 seconds
            current_time = time.time()
            if not hasattr(self, "last_locked_id_warning") or current_time - self.last_locked_id_warning >= 5.0:
                print("⚠️ Locked ID not found in current frame — skipping")
                self.last_locked_id_warning = current_time
            return

        current = valid_metrics_by_id[self.locked_person_id]
        self.live_pose_metrics = [current]

        # Update catch and drive based on knee angle extremes
        if not hasattr(self, "min_knee_angle") or current["knee_angle"] < self.min_knee_angle:
            self.min_knee_angle = current["knee_angle"]
            self.catch_metrics = current

        if not hasattr(self, "max_knee_angle") or current["knee_angle"] > self.max_knee_angle:
            self.max_knee_angle = current["knee_angle"]
            self.drive_metrics = current

        all_non_zero = all(isinstance(v, (float, np.floating)) and v != 0.0 for v in current.values())

        if all_non_zero:
            self.quality_reading_start = None
            self.has_been_qualified = True
        else:
            if self.quality_reading_start is None:
                self.quality_reading_start = now
            elif now - self.quality_reading_start > 3:
                self.has_been_qualified = False

        self.frame_skip_counter = getattr(self, "frame_skip_counter", 0) + 1
        if self.frame_skip_counter % 5 != 0:
            return

        self.batch_start_time = getattr(self, "batch_start_time", time.time())
        self.metric_batch = getattr(self, "metric_batch", [])
        self.metric_batch.append(current)

        if not self.has_been_qualified:
            return

        if time.time() - self.batch_start_time >= 30 and len(self.metric_batch) >= 15:
            print(f"📤 Enqueuing batch of {len(self.metric_batch)} frames for async send…")
            self.send_queue.put(self.metric_batch.copy())
            self.batch_start_time = time.time()
            self.metric_batch = []

    def _sender_loop(self):
        """
        Background thread that receives metric batches from the queue,
        calls SageMaker + Bedrock, then POSTs the result to the EC2 FastAPI.
        Running all network I/O here keeps the webcam thread smooth.
        """
        import boto3, json, time, numpy as np, requests

        def _clean(v):
            try:
                return float(v) if v is not None and not np.isnan(v) else 0.0
            except Exception:
                return 0.0

        ideal = {
            "back_angle": (100, 130),
            "knee_angle": (90, 130),
            "elbow_angle": (90, 160),
            "shoulder_tilt": (5, 15),
            "wrist_diff": (0, 10)
        }

        while True:
            # --- Send catch and drive metrics to UI with proper float conversion ---
            try:
                import numpy as np
                import json
                def convert_floats(obj):
                    if isinstance(obj, dict):
                        return {k: convert_floats(v) for k, v in obj.items()}
                    elif isinstance(obj, list):
                        return [convert_floats(i) for i in obj]
                    elif isinstance(obj, (float, np.floating)):
                        return float(obj)
                    return obj
                if self.catch_metrics and self.drive_metrics:
                    angle_payload = {
                        "catch": convert_floats(self.catch_metrics),
                        "drive": convert_floats(self.drive_metrics)
                    }
                    r2 = requests.post(
                        "http://54.252.213.72:8500/angles",
                        json=angle_payload,
                        headers={"Content-Type": "application/json"},
                        timeout=2
                    )
                    if r2.status_code != 200:
                        print(f"⚠️ UI POST failed {r2.status_code}: {r2.text}")
            except Exception as e:
                print(f"⚠️ Failed to send angle metrics to UI: {e}")

            batch = self.send_queue.get()
            if batch is None:      # optional poison pill to stop thread
                break

            try:
                # ── SageMaker ────────────────────────────────────────────
                csv_rows = [
                    ",".join(
                        str(_clean(m.get(k))) for k in
                        ["back_angle", "knee_angle", "elbow_angle",
                         "shoulder_tilt", "wrist_diff"]
                    )
                    for m in batch
                ]
                csv_input = "\n".join(csv_rows)

                sm = boto3.client("sagemaker-runtime", region_name="ap-southeast-2")
                sm_resp = sm.invoke_endpoint(
                    EndpointName="rowingEndpointSageMaker",
                    ContentType="text/csv",
                    Body=csv_input
                )
                verdict = sm_resp["Body"].read().decode("utf-8").strip()
                print("📥 SageMaker verdict (async):", verdict)

                # ── deviation summary ───────────────────────────────────
                deviation = {}
                for metric, (low, high) in ideal.items():
                    vals = [f[metric] for f in batch if f[metric] is not None]
                    if not vals:
                        continue
                    avg = sum(vals) / len(vals)
                    if avg < low:
                        deviation[metric] = f"too low: {avg:.1f}"
                    elif avg > high:
                        deviation[metric] = f"too high: {avg:.1f}"
                    else:
                        deviation[metric] = f"within range: {avg:.1f}"

                summary = "\n".join(
                    f"The user’s {k.replace('_',' ')} is {v} (ideal {ideal[k][0]}–{ideal[k][1]})."
                    for k, v in deviation.items()
                )

                # ── Bedrock (only if form is bad) ───────────────────────
                if verdict != "1":
                    br = boto3.client("bedrock-runtime", region_name="ap-southeast-2")
                    br_resp = br.invoke_model(
                        modelId="amazon.titan-text-lite-v1",
                        body=json.dumps({"inputText": summary}),
                        contentType="application/json",
                        accept="application/json"
                    )
                    feedback = json.loads(br_resp["body"].read()) \
                              .get("results", [{}])[0].get("outputText",
                                                           "⚠️ No feedback returned.")
                else:
                    feedback = "✅ Good form — keep going!"

                print("🗣️ Bedrock coach feedback (async):", feedback)

                # ── POST to EC2 FastAPI ────────────────────────────────
                clean_batch = [{k: _clean(v) for k, v in m.items()} for m in batch]
                payload = {
                    "timestamp": float(time.time()),
                    "metrics": clean_batch,
                    "sagemaker_verdict": verdict,
                    "bedrock_text": feedback
                }
                r = requests.post(
                    "http://54.252.213.72:8000/feedback",
                    json=payload,
                    headers={"Content-Type": "application/json"},
                    timeout=5
                )
                if r.status_code != 200:
                    print(f"⚠️ EC2 POST failed {r.status_code}: {r.text}")
            except Exception as e:
                print(f"❌ sender thread error: {e}")
                

    def extract_tracks(self, im0):
        """
        Applies object tracking and extracts tracks from an input image or frame.

        Args:
            im0 (ndarray): The input image or frame.

        Examples:
            >>> solution = BaseSolution()
            >>> frame = cv2.imread("path/to/image.jpg")
            >>> solution.extract_tracks(frame)
        """
        self.tracks = self.model.track(
            source=im0, persist=True, classes=self.CFG["classes"], **self.track_add_args
        )

        # Extract tracks for OBB or object detection
        self.track_data = self.tracks[0].obb or self.tracks[0].boxes
        self.keypoints_data = self.tracks[0].keypoints
        self.calculate_angles()

        if self.track_data and self.track_data.id is not None:
            self.boxes = self.track_data.xyxy.cpu()
            self.clss = self.track_data.cls.cpu().tolist()
            self.track_ids = self.track_data.id.int().cpu().tolist()
            # Reset warning timer when tracks are found
            self.last_tracks_found_time = time.time()
        else:
            # Only log warning if no tracks for 3+ seconds
            current_time = time.time()
            if not hasattr(self, "last_tracks_found_time") or current_time - getattr(self, "last_tracks_found_time", 0) >= 3.0:
                if not hasattr(self, "last_no_tracks_warning") or current_time - getattr(self, "last_no_tracks_warning", 0) >= 3.0:
                    LOGGER.warning("WARNING ⚠️ no tracks found!")
                    self.last_no_tracks_warning = current_time
            self.boxes, self.clss, self.track_ids = [], [], []


    def store_tracking_history(self, track_id, box):
        """
        Stores the tracking history of an object.

        This method updates the tracking history for a given object by appending the center point of its
        bounding box to the track line. It maintains a maximum of 30 points in the tracking history.

        Args:
            track_id (int): The unique identifier for the tracked object.
            box (List[float]): The bounding box coordinates of the object in the format [x1, y1, x2, y2].

        Examples:
            >>> solution = BaseSolution()
            >>> solution.store_tracking_history(1, [100, 200, 300, 400])
        """
        # Store tracking history
        self.track_line = self.track_history[track_id]
        self.track_line.append(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2))
        if len(self.track_line) > 30:
            self.track_line.pop(0)

    def initialize_region(self):
        """Initialize the counting region and line segment based on configuration settings."""
        if self.region is None:
            self.region = [(20, 400), (1080, 400), (1080, 360), (20, 360)]
        self.r_s = (
            self.Polygon(self.region)
            if len(self.region) >= 3
            else self.LineString(self.region)
        )  # region or line

    def display_output(self, im0):


        def get_point(kpts, i):
            try:
                return (kpts[i][0], kpts[i][1]) if kpts[i][2] > 0.3 else None
            except IndexError:
                return None

        def calc_angle(a, b, c):
            if None in (a, b, c):
                return None
            ab = np.array(a) - np.array(b)
            cb = np.array(c) - np.array(b)
            cosine = np.dot(ab, cb) / (np.linalg.norm(ab) * np.linalg.norm(cb))
            return np.degrees(np.arccos(np.clip(cosine, -1.0, 1.0)))



        def draw_angle_label(center, angle, a=None, b=None, c=None, radius=30):
            if center and angle is not None and a and b and c:
                x, y = int(center[0]), int(center[1])

                ab = np.array(a) - np.array(b)
                cb = np.array(c) - np.array(b)

                def vector_angle(v):
                    return np.degrees(np.arctan2(v[1], v[0])) % 360

                angle1 = vector_angle(cb)
                angle2 = vector_angle(ab)

                # Force minor arc direction
                sweep = (angle2 - angle1 + 360) % 360
                if sweep > 180:
                    sweep = 360 - sweep
                    angle1, angle2 = angle2, angle1

                # Clamp angle value to stay consistent
                if angle > 180:
                    angle = 360 - angle

                # --- Glow arc with overlay and blending ---
                overlay = im0.copy()
                cv2.ellipse(overlay, (x, y), (radius, radius), 0, angle1, angle1 + sweep, (255, 255, 0), 2, cv2.LINE_AA)
                cv2.addWeighted(overlay, 0.5, im0, 0.5, 0, im0)

                # Draw angle label at midpoint
                mid_angle = angle1 + sweep / 2
                label_x = int(x + (radius + 15) * np.cos(np.radians(mid_angle)))
                label_y = int(y + (radius + 15) * np.sin(np.radians(mid_angle)))
                cv2.putText(im0, f"{int(angle)} deg", (label_x, label_y),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 2)
        """
        Display the results of the processing, which could involve showing frames, printing counts, or saving results.

        This method is responsible for visualizing the output of the object detection and tracking process. It displays
        the processed frame with annotations, and allows for user interaction to close the display.

        Args:
            im0 (numpy.ndarray): The input image or frame that has been processed and annotated.

        Examples:
            >>> solution = BaseSolution()
            >>> frame = cv2.imread("path/to/image.jpg")
            >>> solution.display_output(frame)

        Notes:
            - This method will only display output if the 'show' configuration is set to True and the environment
              supports image display.
            - The display can be closed by pressing the 'q' key.
        """
        # # Helper functions for angle calculation and display
        # def get_point(kpts, i):
        #     try:
        #         return (kpts[i][0], kpts[i][1]) if kpts[i][2] > 0.3 else None
        #     except IndexError:
        #         return None
                
        # def calc_angle(a, b, c):
        #     if None in (a, b, c):
        #         return None
        #     ab = np.array(a) - np.array(b)
        #     cb = np.array(c) - np.array(b)
        #     cosine = np.dot(ab, cb) / (np.linalg.norm(ab) * np.linalg.norm(cb))
        #     return np.degrees(np.arccos(np.clip(cosine, -1.0, 1.0)))
            
        # def draw_angle_label(joint_pos, angle, pt1, joint, pt2):
        #     if None in (joint_pos, angle, pt1, joint, pt2):
        #         return
        #     cv2.putText(im0, f"{angle:.1f}°", 
        #                (int(joint_pos[0])+10, int(joint_pos[1])), 
        #                cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0, 255, 255), 1)
        
        # Draw stick figure keypoints and connections for only the locked-on person
        if self.keypoints_data is not None:
            try:
                for idx, kpts_tensor in enumerate(self.keypoints_data.data):
                    if idx >= len(self.track_ids) or self.track_ids[idx] != self.locked_person_id:
                        continue

                    kpts = kpts_tensor.cpu().numpy()
                    if kpts.ndim == 1:
                        try:
                            kpts = kpts.reshape(-1, 3)
                        except ValueError:
                            continue  # Skip invalid keypoint data

                    # ➕ Elbow angles
                    right_shoulder = get_point(kpts, 6)
                    right_elbow = get_point(kpts, 8)
                    right_wrist = get_point(kpts, 10)
                    elbow_angle_right = calc_angle(right_shoulder, right_elbow, right_wrist)
                    draw_angle_label(right_elbow, elbow_angle_right, right_shoulder, right_elbow, right_wrist)

                    left_shoulder = get_point(kpts, 5)
                    left_elbow = get_point(kpts, 7)
                    left_wrist = get_point(kpts, 9)
                    elbow_angle_left = calc_angle(left_shoulder, left_elbow, left_wrist)
                    draw_angle_label(left_elbow, elbow_angle_left, left_shoulder, left_elbow, left_wrist)

                    # ➕ Knee angles
                    right_hip = get_point(kpts, 12)
                    right_knee = get_point(kpts, 14)
                    right_ankle = get_point(kpts, 16)
                    knee_angle_right = calc_angle(right_hip, right_knee, right_ankle)
                    draw_angle_label(right_knee, knee_angle_right, right_hip, right_knee, right_ankle)

                    left_hip = get_point(kpts, 11)
                    left_knee = get_point(kpts, 13)
                    left_ankle = get_point(kpts, 15)
                    knee_angle_left = calc_angle(left_hip, left_knee, left_ankle)
                    draw_angle_label(left_knee, knee_angle_left, left_hip, left_knee, left_ankle)

                    if kpts.ndim == 1:
                        try:
                            kpts = kpts.reshape(-1, 3)
                        except ValueError:
                            continue  # Skip invalid keypoint data
                    # Add virtual sternum and draw it
                    left_shoulder = kpts[5] if kpts[5][2] > 0.3 else None
                    right_shoulder = kpts[6] if kpts[6][2] > 0.3 else None
                    sternum = None
                    if left_shoulder is not None and right_shoulder is not None:
                        sternum_x = (left_shoulder[0] + right_shoulder[0]) / 2
                        sternum_y = (left_shoulder[1] + right_shoulder[1]) / 2
                        # Move sternum lower by interpolating towards the midpoint of the hips
                        left_hip = kpts[11] if kpts[11][2] > 0.3 else None
                        right_hip = kpts[12] if kpts[12][2] > 0.3 else None
                        if left_hip is not None and right_hip is not None:
                            hip_mid_y = (left_hip[1] + right_hip[1]) / 2
                            sternum_y = sternum_y + (hip_mid_y - sternum_y) * 0.33
                        sternum = (sternum_x, sternum_y, 1.0)
                        cv2.circle(im0, (int(sternum_x), int(sternum_y)), 4, (0, 255, 255), -1)

                    # --- Dual-layer glow effect for keypoints ---
                    for i in range(kpts.shape[0]):
                        x, y, conf = kpts[i]
                        if conf > 0.3 and x > 0 and y > 0:
                            cv2.circle(im0, (int(x), int(y)), 8, (255, 255, 0), 2, lineType=cv2.LINE_AA)  # glow layer
                            cv2.circle(im0, (int(x), int(y)), 3, (255, 255, 255), -1, lineType=cv2.LINE_AA)  # core

                    # Filter out connections with undefined or low confidence keypoints
                    for pt1_idx, pt2_idx in KEYPOINT_CONNECTIONS:
                        if pt1_idx >= len(kpts) or pt2_idx >= len(kpts):
                            continue
                        x1, y1, c1 = kpts[pt1_idx]
                        x2, y2, c2 = kpts[pt2_idx]
                        if c1 > 0.3 and c2 > 0.3:
                            cv2.line(im0, (int(x1), int(y1)), (int(x2), int(y2)), (255, 255, 100), 2, lineType=cv2.LINE_AA)
                    # Draw lines from nose to sternum and hips to sternum
                    if sternum is not None:
                        nose = kpts[0]
                        if nose is not None and nose[2] > 0.3:
                            cv2.line(im0, (int(nose[0]), int(nose[1])), (int(sternum[0]), int(sternum[1])), (255, 255, 0), 2)
                        for hip_idx in [11, 12]:
                            hip = kpts[hip_idx]
                            if hip is not None and hip[2] > 0.3:
                                cv2.line(im0, (int(sternum[0]), int(sternum[1])), (int(hip[0]), int(hip[1])), (255, 255, 0), 2)
            except Exception as e:
                print(f"⚠️ Error in keypoint rendering: {e}")


        y_offset = 20
        x_pos = im0.shape[1] - 250  # right-align text near top right
        
        default_metrics = {
            "back_angle": 0,
            "knee_angle": 0,
            "elbow_angle": 0,
            "shoulder_tilt": 0,
            "wrist_diff": 0
        }
        metrics = default_metrics.copy()
        if self.live_pose_metrics:
            for k, v in self.live_pose_metrics[0].items():
                if v is not None:
                    metrics[k] = v
        
        # Save data to DynamoDB table only if we have tracks
        if self.uploader and len(self.track_ids) > 0 and self.locked_person_id is not None:
            # Prepare data for API with float conversion
            api_data = {}
            for k, v in metrics.items():
                # Convert numpy types to Python native types
                if isinstance(v, np.number):
                    api_data[k] = float(v)
                else:
                    api_data[k] = v
            # Print metrics to verify data
            print(f"Metrics data: {api_data}")
            api_data["session"] = self.session_id
            api_data["timestamp"] = datetime.datetime.utcnow().isoformat()
            # Add to batch uploader queue
            self.uploader.add_data(api_data)
            # No fallback to direct API calls - only use batch uploads

        feedback_labels = {
            "back_angle": "Back Posture",
            "knee_angle": "Knee Angle",
            "elbow_angle": "Elbow Angle",
            "shoulder_tilt": "Shoulder Tilt",
            "wrist_diff": "Wrist Symmetry"
        }

        #for key, label in feedback_labels.items():
        #    value = metrics.get(key)
        #    if value is not None:
        #        text = f"{label}: {value:.1f}"
        #        cv2.putText(im0, text, (x_pos, y_offset),
        #                    cv2.FONT_HERSHEY_SIMPLEX, 0.5, (0,255,255), 1)
        #        y_offset += 20
        if self.last_stage:
            cv2.putText(im0, f"Stage: {self.last_stage}", (10, 20),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 165, 255), 2)

        if self.CFG.get("show") and self.env_check and self.imshow_enabled:
            cv2.imshow("Ultralytics Solutions", im0)
            if cv2.waitKey(1) & 0xFF == ord("q"):
                return


def run(args): 
    
    # Set device to CPU if requested
    device = "cpu" if args.cpu else "0"
    session_name = "row-default"
    if args.gstreamer:
        sensor = int(os.environ.get("CAMERA_ID")) or 0
        session_name = f"row{sensor}"
    
    # Create a RowMonitor instance with basic config
    monitor = RowMonitor(model="yolov8n-pose.pt", show=True, session=session_name, 
                         no_dynamo=args.no_dynamo, verbose=args.verbose, 
                         enable_imshow=args.imshow,
                         device=device, half=not args.cpu)
    
    # Mode 1: From file
    if args.file is not None:
        cap = cv2.VideoCapture(args.file)
        if not cap.isOpened():
            print("❌ Error: Could not open video file.")
            return
        
        print("✅ Video file opened. Starting pose detection...")
    
    # Mode 2: gstreamer (production) - rtsp stream enabled by default
    elif args.gstreamer:
        # Parameters
        sensor = int(os.environ.get("CAMERA_ID")) or 0
        flip_method = 2
        capture_width = 1920
        capture_height = 1080
        fps = 60
        output_width = 960
        output_height= 540
        h264_bitrate = 2048
        stream_name = f"row{sensor}"
        
        # Use Jetson camera via GStreamer with confirmed working pipeline
        pipeline = (
            f"nvarguscamerasrc sensor-id={sensor} ! "
            f"video/x-raw(memory:NVMM),width={capture_width},height={capture_height},framerate={fps}/1 ! "
            f"nvvidconv flip-method={flip_method} ! video/x-raw,width=(int){output_width},height=(int){output_height},format=(string)BGRx ! "
            "videoconvert ! video/x-raw,format=(string)BGR ! "
        # "appsink drop=true max-buffers={max_buffers} max-lateness={max_lateness}
            "appsink"
        )
        print(f"pipeline: {pipeline}")
        cap = cv2.VideoCapture(pipeline, cv2.CAP_GSTREAMER)

        if not cap.isOpened():
            print("❌ Error: Could not open GStreamer camera.")
            return
        
        print(f"✅ GStreamer camera opened with sensor ID {sensor}. Starting pose detection...")
        
        # Configure RTSP output if requested
        # Use default path if none provided
        rtsp_pipeline = (
            "appsrc ! "
            "videoconvert ! video/x-raw,format=I420 ! "
            "queue ! "
            f"x264enc bitrate={h264_bitrate} speed-preset=ultrafast tune=zerolatency ! "
            f"h264parse ! rtspclientsink location=rtsp://172.21.88.221:8554/{stream_name}"
        )
        
        # Run following to preview streamd GST_DEBUG=3 gst-launch-1.0 rtspsrc location=rtsp://127.0.0.1:8554/test latency=200 ! decodebin ! nvvidconv ! autovideosink
        
        # Working udp
        # udp_pipeline = (
        #     "appsrc ! videoconvert ! video/x-raw,format=I420,width=1280,height=720,framerate=60/1 ! "
        #     "x264enc tune=zerolatency bitrate=500 speed-preset=superfast ! "
        #     "rtph264pay config-interval=1 pt=96 ! "
        #     "udpsink host=127.0.0.1 port=8554"
        # )
        out = cv2.VideoWriter(
            rtsp_pipeline,
            cv2.CAP_GSTREAMER,
            0,
            24.0,
            (960, 540),
            True
        )
        
        if not out.isOpened():
            print("⚠️ GStreamer output not opened, continuing without streaming...")
            out = None
        else:
            print(f"✅ RTSP streaming enabled at rtsp://172.21.88.221:8554{stream_name}")

    # Mode 3: Default - camera mode
    else:
        camera_index = args.camera if args.camera is not None else 0 # (0 = default webcam)
        
        cap = cv2.VideoCapture(camera_index)

        if not cap.isOpened():
            print("❌ Error: Could not open webcam.")
            return
        
        print("✅ Webcam opened. Starting pose detection...")

    while True:
        ret, frame = cap.read()
        if not ret:
            print("⚠️ Failed to grab frame. Exiting...")
            break

        monitor.extract_tracks(frame)
        monitor.display_output(frame)
        
        # Stream the frame over RTSP if enabled
        if args.gstreamer and out is not None:
            out.write(frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break
    
    if hasattr(monitor, 'uploader'):
        monitor.uploader.shutdown()
    
    cap.release()
    if args.gstreamer and out is not None:
        out.release()
    cv2.destroyAllWindows()
    


def main():
    """
    Use GStreamer with sensor ID 1
    python main.py --gstreamer --sensor 1

    Use GStreamer with RTSP streaming to a custom path
    python main.py --gstreamer --rtsp rowing_stream

    Use CPU instead of GPU
    python main.py --cpu

    Combine options
    python main.py --gstreamer --sensor 1 --rtsp rowing_stream --cpu
    """
    
    parser = argparse.ArgumentParser(description="Rowing Form Monitor")
    
    input_group = parser.add_mutually_exclusive_group(required=False)
    input_group.add_argument('-c', '--camera', type=int, required=False, help='Camera index to use for webcam input. Defaults to 0 as primary webcam.')    
    input_group.add_argument('-f', '--file', type=str, required=False, help='Path to the video to run against file.')
    input_group.add_argument('-g', '--gstreamer', action='store_true', required=False, help='Use GStreamer pipeline for Jetson camera input.')
    

    # parser.add_argument('-r', '--rtsp', type=str, required=False, help='Enable RTSP streaming output with specified path (default: /test)')
    parser.add_argument('-n', '--no-dynamo', action='store_true', required=False, help='Disables saving data in DynamoDB.', default=False)
    parser.add_argument('-i', '--imshow', action='store_true', required=False, help='Enables imshow - preview of video.', default=False)
    parser.add_argument('-v', '--verbose', action='store_true', required=False, help='Enable verbose output.', default=False)
    parser.add_argument('--cpu', action='store_true', help='Use CPU instead of GPU for inference', default=False)
        
    args = parser.parse_args()
    # validate_args(args)
    
    run(args)
    
if __name__ == "__main__":
    # export LD_PRELOAD=/usr/lib/aarch64-linux-gnu/libgstnvarguscamerasrc.so python main.py -g
    main()
