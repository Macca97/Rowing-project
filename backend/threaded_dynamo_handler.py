import threading
import queue
import time
from backend.dynamo_handler import DynamoHandler
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ThreadedDynamoHandler")

class ThreadedDynamoHandler:
    """
    A threaded handler for DynamoDB operations that prevents blocking the main application.
    Uses a queue to manage operations that will be processed in a background thread.
    """
    
    def __init__(self, table_name=None, max_queue_size=100):
        """
        Initialize the threaded DynamoDB handler.
        
        Args:
            table_name (str, optional): DynamoDB table name. Defaults to None (uses environment variable).
            max_queue_size (int, optional): Maximum size of the operation queue. Defaults to 100.
        """
        self.dynamo_handler = DynamoHandler(table_name)
        self.queue = queue.Queue(maxsize=max_queue_size)
        self.worker_thread = None
        self.running = False
        self.start_worker()
    
    def start_worker(self):
        """Start the worker thread to process queue items."""
        if self.worker_thread is None or not self.worker_thread.is_alive():
            self.running = True
            self.worker_thread = threading.Thread(target=self._process_queue, daemon=True)
            self.worker_thread.start()
            logger.info("DynamoDB worker thread started")
    
    def stop_worker(self):
        """Stop the worker thread."""
        self.running = False
        if self.worker_thread and self.worker_thread.is_alive():
            self.worker_thread.join(timeout=5.0)
            logger.info("DynamoDB worker thread stopped")
    
    def _process_queue(self):
        """Process items from the queue until stopped."""
        while self.running:
            try:
                # Get item from queue with a timeout to allow checking the running flag
                item = self.queue.get(block=True, timeout=1.0)
                
                if item is None:  # None is a signal to stop
                    break
                    
                # Process the item based on its operation type
                operation, args, kwargs = item
                
                try:
                    if operation == 'save_rowing_data':
                        self.dynamo_handler.save_rowing_data(*args, **kwargs)
                    # Add other operations as needed
                    
                    logger.info(f"Successfully processed {operation}")
                    
                except Exception as e:
                    logger.error(f"Error processing {operation}: {str(e)}")
                
                finally:
                    # Mark this task as done
                    self.queue.task_done()
                    
            except queue.Empty:
                # Queue timeout occurred, loop again to check running flag
                continue
            
            except Exception as e:
                logger.error(f"Unexpected error in DynamoDB worker: {str(e)}")
                # Small delay before continuing to prevent CPU spinning on errors
                time.sleep(0.5)
    
    def save_rowing_data(self, data):
        """
        Queue rowing data to be saved to DynamoDB.
        
        Args:
            data (dict): Rowing data dictionary containing metrics
        
        Returns:
            bool: True if item was queued, False if queue is full
        """
        try:
            # Add to queue with a timeout to prevent blocking indefinitely
            self.queue.put(('save_rowing_data', (data,), {}), block=True, timeout=0.1)
            return True
        except queue.Full:
            logger.warning("Queue is full, rowing data not saved")
            return False
    
    def __del__(self):
        """Ensure worker thread is stopped when object is deleted."""
        self.stop_worker()