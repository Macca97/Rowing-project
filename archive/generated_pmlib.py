import usb.core
import usb.util
import struct
import time
from enum import Enum


class CSAFECommands(Enum):
    # Public Short Commands
    GETSTATUS_CMD = 0x80
    RESET_CMD = 0x81
    GOIDLE_CMD = 0x82
    GOHAVEID_CMD = 0x83
    GOINUSE_CMD = 0x85
    GOFINISHED_CMD = 0x86
    GOREADY_CMD = 0x87
    BADID_CMD = 0x88
    GETVERSION_CMD = 0x91
    GETID_CMD = 0x92
    GETUNITS_CMD = 0x93
    GETSERIAL_CMD = 0x94

    # Public Long Commands
    SETTWORK_CMD = 0x20
    SETHORIZONTAL_CMD = 0x21
    SETCALORIES_CMD = 0x23
    SETPROGRAM_CMD = 0x24
    SETPOWER_CMD = 0x34

    # C2 Proprietary Command Wrappers
    SETUSERCFG1_CMD = 0x1A
    SETPMCFG_CMD = 0x76
    SETPMDATA_CMD = 0x77
    GETPMCFG_CMD = 0x7E
    GETPMDATA_CMD = 0x7F

    # C2 Proprietary Short Commands
    PM_GET_WORKOUTTYPE = 0x89
    PM_GET_WORKOUTSTATE = 0x8D
    PM_GET_STROKESTATE = 0xBF

    # C2 Proprietary Long Commands
    PM_SET_SPLITDURATION = 0x05
    PM_SET_SCREENSTATE = 0x13


class CSAFEFlags(Enum):
    STANDARD_FRAME_START_FLAG = 0xF1
    EXTENDED_FRAME_START_FLAG = 0xF0
    STOP_FRAME_FLAG = 0xF2
    BYTE_STUFFING_FLAG = 0xF3


class WorkoutType(Enum):
    JUSTROW_NOSPLITS = 0
    JUSTROW_SPLITS = 1
    FIXEDDIST_NOSPLITS = 2
    FIXEDDIST_SPLITS = 3
    FIXEDTIME_NOSPLITS = 4
    FIXEDTIME_SPLITS = 5
    FIXEDTIME_INTERVAL = 6
    FIXEDDIST_INTERVAL = 7
    VARIABLE_INTERVAL = 8
    VARIABLE_UNDEFINEDREST_INTERVAL = 9
    FIXEDCALORIE_SPLITS = 10


class C2PerformanceMonitor:
    def __init__(self):
        # Concept2 PM USB parameters
        self.vendor_id = 0x17A4
        self.product_id = {"PM3": 0x0001, "PM4": 0x0002, "PM5": 0x0003}
        self.device = None
        self.interface = 0
        self.endpoint_out = 0x04
        self.endpoint_in = 0x83
        self.report_id = 0x02  # For 120-byte reports
        self.timeout = 1000  # ms

    def connect(self):
        """Connect to a Concept2 Performance Monitor."""
        # Try to connect to PM5, then PM4, then PM3
        for pm_type, prod_id in self.product_id.items():
            self.device = usb.core.find(idVendor=self.vendor_id, idProduct=prod_id)
            if self.device:
                print(f"Connected to {pm_type}")
                break

        if self.device is None:
            raise ValueError("Concept2 Performance Monitor not found")

        # If device is in use or has kernel driver attached, detach it
        if self.device.is_kernel_driver_active(self.interface):
            try:
                self.device.detach_kernel_driver(self.interface)
            except usb.core.USBError as e:
                raise ValueError(f"Could not detach kernel driver: {str(e)}")

        # Set the configuration and claim the interface
        try:
            self.device.set_configuration()
            usb.util.claim_interface(self.device, self.interface)
        except usb.core.USBError as e:
            raise ValueError(f"Could not set configuration: {str(e)}")

        return True

    def disconnect(self):
        """Disconnect from the Performance Monitor."""
        if self.device:
            usb.util.release_interface(self.device, self.interface)
            if self.device.is_kernel_driver_active(self.interface):
                self.device.attach_kernel_driver(self.interface)

    def _byte_stuffing(self, data):
        """Apply byte stuffing to avoid special bytes in the frame."""
        result = bytearray()
        for byte in data:
            if byte in [0xF0, 0xF1, 0xF2, 0xF3]:
                result.append(CSAFEFlags.BYTE_STUFFING_FLAG.value)
                if byte == 0xF0:
                    result.append(0x00)
                elif byte == 0xF1:
                    result.append(0x01)
                elif byte == 0xF2:
                    result.append(0x02)
                elif byte == 0xF3:
                    result.append(0x03)
            else:
                result.append(byte)
        return result

    def _byte_unstuffing(self, data):
        """Remove byte stuffing from the received data."""
        result = bytearray()
        i = 0
        while i < len(data):
            if data[i] == CSAFEFlags.BYTE_STUFFING_FLAG.value and i + 1 < len(data):
                if data[i + 1] == 0x00:
                    result.append(0xF0)
                elif data[i + 1] == 0x01:
                    result.append(0xF1)
                elif data[i + 1] == 0x02:
                    result.append(0xF2)
                elif data[i + 1] == 0x03:
                    result.append(0xF3)
                i += 2
            else:
                result.append(data[i])
                i += 1
        return result

    def _calculate_checksum(self, data):
        """Calculate XOR checksum for CSAFE frame."""
        checksum = 0
        for byte in data:
            checksum ^= byte
        return checksum

    def _build_short_command(self, command):
        """Build a CSAFE short command."""
        return bytearray([command])

    def _build_long_command(self, command, data):
        """Build a CSAFE long command with data."""
        cmd_data = bytearray([command, len(data)]) + bytearray(data)
        return cmd_data

    def _build_frame(self, commands):
        """Build a complete CSAFE frame with the given commands."""
        frame_contents = bytearray()
        for cmd in commands:
            frame_contents.extend(cmd)

        # Apply byte stuffing to the frame contents
        stuffed_contents = self._byte_stuffing(frame_contents)

        # Calculate checksum on the original (unstuffed) contents
        checksum = self._calculate_checksum(frame_contents)

        # Apply byte stuffing to the checksum if needed
        stuffed_checksum = self._byte_stuffing(bytearray([checksum]))

        # Assemble the complete frame
        complete_frame = (
            bytearray([CSAFEFlags.STANDARD_FRAME_START_FLAG.value])
            + stuffed_contents
            + stuffed_checksum
            + bytearray([CSAFEFlags.STOP_FRAME_FLAG.value])
        )

        return complete_frame

    def _parse_response(self, response_data):
        """Parse a CSAFE response frame."""
        if len(response_data) < 3:
            raise ValueError("Response too short")

        # Check start and end flags
        if response_data[0] != CSAFEFlags.STANDARD_FRAME_START_FLAG.value:
            raise ValueError("Invalid start flag")
        if response_data[-1] != CSAFEFlags.STOP_FRAME_FLAG.value:
            raise ValueError("Invalid stop flag")

        # Extract the frame contents (remove start/stop flags and checksum)
        frame_contents = response_data[1:-2]

        # Apply byte unstuffing
        unstuffed_contents = self._byte_unstuffing(frame_contents)

        # Extract status byte
        status = unstuffed_contents[0]

        # Parse the rest of the response
        parsed_data = {
            "status": status,
            "frame_count": 1 if (status & 0x80) else 0,
            "prev_frame_status": (status & 0x30) >> 4,
            "state": status & 0x0F,
            "responses": [],
        }

        # Parse individual command responses from the frame
        i = 1
        while i < len(unstuffed_contents):
            # Check if we have at least a command byte and data byte count
            if i + 1 >= len(unstuffed_contents):
                break

            cmd = unstuffed_contents[i]
            data_len = unstuffed_contents[i + 1] if (cmd & 0x80) == 0 else 0

            if (cmd & 0x80) == 0:  # Long command
                if i + 2 + data_len > len(unstuffed_contents):
                    break
                cmd_data = unstuffed_contents[i + 2 : i + 2 + data_len]
                parsed_data["responses"].append({"command": cmd, "data": cmd_data})
                i += 2 + data_len
            else:  # Short command
                parsed_data["responses"].append({"command": cmd, "data": bytearray()})
                i += 1

        return parsed_data

    def send_command(self, commands):
        """Send a CSAFE command frame to the PM and wait for response."""
        if not self.device:
            raise ValueError("Not connected to a Performance Monitor")

        # Build the complete frame
        frame = self._build_frame(commands)

        # Add the report ID for HID communication
        data_to_send = bytearray([self.report_id]) + frame

        # Pad to the required length (120 bytes for PM)
        if len(data_to_send) < 121:
            data_to_send.extend([0] * (121 - len(data_to_send)))

        # Send the command
        bytes_written = self.device.write(
            self.endpoint_out, data_to_send, timeout=self.timeout
        )

        # Wait a bit for the PM to process
        time.sleep(0.1)

        # Read the response
        response = self.device.read(self.endpoint_in, 121, timeout=self.timeout)

        # Parse and return the response
        if len(response) > 0 and response[0] == self.report_id:
            # Remove the report ID
            response_data = response[1:]
            # Find the actual frame data by looking for the start flag
            for i, byte in enumerate(response_data):
                if byte == CSAFEFlags.STANDARD_FRAME_START_FLAG.value:
                    # Find the end flag
                    for j in range(i, len(response_data)):
                        if response_data[j] == CSAFEFlags.STOP_FRAME_FLAG.value:
                            return self._parse_response(response_data[i : j + 1])

        raise ValueError("Invalid or no response received")

    def get_status(self):
        """Get the current status of the PM."""
        cmd = self._build_short_command(CSAFECommands.GETSTATUS_CMD.value)
        return self.send_command([cmd])

    def reset(self):
        """Reset the PM."""
        cmd = self._build_short_command(CSAFECommands.RESET_CMD.value)
        return self.send_command([cmd])

    def go_ready(self):
        """Set the PM to Ready state."""
        cmd = self._build_short_command(CSAFECommands.GOREADY_CMD.value)
        return self.send_command([cmd])

    def go_in_use(self):
        """Set the PM to In Use state."""
        cmd = self._build_short_command(CSAFECommands.GOINUSE_CMD.value)
        return self.send_command([cmd])

    def get_version(self):
        """Get the PM version information."""
        cmd = self._build_short_command(CSAFECommands.GETVERSION_CMD.value)
        return self.send_command([cmd])

    def get_serial(self):
        """Get the PM serial number."""
        cmd = self._build_short_command(CSAFECommands.GETSERIAL_CMD.value)
        return self.send_command([cmd])

    def get_workout_type(self):
        """Get the current workout type."""
        wrapper_cmd = self._build_short_command(CSAFECommands.SETUSERCFG1_CMD.value)
        pm_cmd = self._build_short_command(CSAFECommands.PM_GET_WORKOUTTYPE.value)
        wrapped_cmd = self._build_long_command(
            CSAFECommands.SETUSERCFG1_CMD.value, pm_cmd
        )
        return self.send_command([wrapped_cmd])

    def get_workout_state(self):
        """Get the current workout state."""
        wrapper_cmd = self._build_short_command(CSAFECommands.SETUSERCFG1_CMD.value)
        pm_cmd = self._build_short_command(CSAFECommands.PM_GET_WORKOUTSTATE.value)
        wrapped_cmd = self._build_long_command(
            CSAFECommands.SETUSERCFG1_CMD.value, pm_cmd
        )
        return self.send_command([wrapped_cmd])

    def set_workout_time(self, hours, minutes, seconds):
        """Set a fixed time workout."""
        cmd_data = bytearray([hours, minutes, seconds])
        cmd = self._build_long_command(CSAFECommands.SETTWORK_CMD.value, cmd_data)
        return self.send_command([cmd])

    def set_workout_distance(self, distance_meters):
        """Set a fixed distance workout in meters."""
        # Convert distance to 2-byte value
        distance_lsb = distance_meters & 0xFF
        distance_msb = (distance_meters >> 8) & 0xFF
        cmd_data = bytearray(
            [distance_lsb, distance_msb, 0x21]
        )  # 0x21 = km, units specifier
        cmd = self._build_long_command(CSAFECommands.SETHORIZONTAL_CMD.value, cmd_data)
        return self.send_command([cmd])

    def set_split_duration(self, distance_meters=None, seconds=None):
        """Set split duration for a workout."""
        wrapper_cmd = CSAFECommands.SETUSERCFG1_CMD.value
        pm_cmd = CSAFECommands.PM_SET_SPLITDURATION.value

        if distance_meters is not None:
            # Set distance-based splits
            distance_lsb = distance_meters & 0xFF
            distance_msb = (distance_meters >> 8) & 0xFF
            cmd_data = bytearray(
                [0x80, distance_lsb, distance_msb, 0x00, 0x00]
            )  # 0x80 = distance identifier
        elif seconds is not None:
            # Set time-based splits
            time_lsb = (seconds * 100) & 0xFF
            time_msb = ((seconds * 100) >> 8) & 0xFF
            cmd_data = bytearray(
                [0x00, time_lsb, time_msb, 0x00, 0x00]
            )  # 0x00 = time identifier
        else:
            raise ValueError("Either distance_meters or seconds must be provided")

        pm_cmd_full = bytearray([pm_cmd, 0x05]) + cmd_data
        wrapped_cmd = self._build_long_command(wrapper_cmd, pm_cmd_full)
        return self.send_command([wrapped_cmd])

    def set_workout_just_row(self):
        """Configure a Just Row workout with splits."""
        # Use the proprietary CSAFE wrapper to set workout type to JustRow with splits
        wrapper_cmd = CSAFECommands.SETPMCFG_CMD.value
        pm_cmd = 0x01  # CSAFE_PM_SET_WORKOUTTYPE
        workout_type = bytearray([0x01])  # 1 = JUSTROW_SPLITS
        pm_cmd_full = bytearray([pm_cmd, 0x01]) + workout_type
        wrapped_cmd = self._build_long_command(wrapper_cmd, pm_cmd_full)

        # Set the screen state to prepare to row
        pm_screen_cmd = 0x13  # CSAFE_PM_SET_SCREENSTATE
        screen_data = bytearray(
            [0x01, 0x01]
        )  # SCREENTYPE_WORKOUT, SCREENVALUEWORKOUT_PREPARETOROWWORKOUT
        pm_screen_full = bytearray([pm_screen_cmd, 0x02]) + screen_data
        screen_cmd = self._build_long_command(wrapper_cmd, pm_screen_full)

        return self.send_command([wrapped_cmd, screen_cmd])

    def set_workout_fixed_distance(self, distance_meters, split_distance=500):
        """Configure a Fixed Distance workout with splits."""
        # Set horizontal distance
        distance_lsb = distance_meters & 0xFF
        distance_msb = (distance_meters >> 8) & 0xFF
        horiz_cmd_data = bytearray(
            [distance_lsb, distance_msb, 0x21]
        )  # 0x21 = km, units specifier
        horiz_cmd = self._build_long_command(
            CSAFECommands.SETHORIZONTAL_CMD.value, horiz_cmd_data
        )

        # Set workout type to fixed distance with splits
        wrapper_cmd = CSAFECommands.SETUSERCFG1_CMD.value
        pm_cmd = 0x01  # CSAFE_PM_SET_WORKOUTTYPE
        workout_type = bytearray([0x03])  # 3 = FIXEDDIST_SPLITS
        pm_cmd_full = bytearray([pm_cmd, 0x01]) + workout_type
        type_wrapped_cmd = self._build_long_command(
            CSAFECommands.SETPMCFG_CMD.value, pm_cmd_full
        )

        # Set split distance
        split_cmd = self.set_split_duration(distance_meters=split_distance)

        # Set workout program
        program_cmd_data = bytearray([0x00, 0x00])  # 0x00 = programmed workout
        program_cmd = self._build_long_command(
            CSAFECommands.SETPROGRAM_CMD.value, program_cmd_data
        )

        # Set the screen state to prepare to row
        pm_screen_cmd = 0x13  # CSAFE_PM_SET_SCREENSTATE
        screen_data = bytearray(
            [0x01, 0x01]
        )  # SCREENTYPE_WORKOUT, SCREENVALUEWORKOUT_PREPARETOROWWORKOUT
        pm_screen_full = bytearray([pm_screen_cmd, 0x02]) + screen_data
        screen_cmd = self._build_long_command(
            CSAFECommands.SETPMCFG_CMD.value, pm_screen_full
        )

        return self.send_command(
            [horiz_cmd, type_wrapped_cmd, split_cmd, program_cmd, screen_cmd]
        )

    def set_workout_fixed_time(
        self, minutes, seconds, split_minutes=5, split_seconds=0
    ):
        """Configure a Fixed Time workout with splits."""
        # Set time
        time_cmd_data = bytearray([0, minutes, seconds])
        time_cmd = self._build_long_command(
            CSAFECommands.SETTWORK_CMD.value, time_cmd_data
        )

        # Set workout type to fixed time with splits
        wrapper_cmd = CSAFECommands.SETUSERCFG1_CMD.value
        pm_cmd = 0x01  # CSAFE_PM_SET_WORKOUTTYPE
        workout_type = bytearray([0x05])  # 5 = FIXEDTIME_SPLITS
        pm_cmd_full = bytearray([pm_cmd, 0x01]) + workout_type
        type_wrapped_cmd = self._build_long_command(
            CSAFECommands.SETPMCFG_CMD.value, pm_cmd_full
        )

        # Set split time
        split_seconds_total = split_minutes * 60 + split_seconds
        split_cmd = self.set_split_duration(seconds=split_seconds_total)

        # Set workout program
        program_cmd_data = bytearray([0x00, 0x00])  # 0x00 = programmed workout
        program_cmd = self._build_long_command(
            CSAFECommands.SETPROGRAM_CMD.value, program_cmd_data
        )

        # Set the screen state to prepare to row
        pm_screen_cmd = 0x13  # CSAFE_PM_SET_SCREENSTATE
        screen_data = bytearray(
            [0x01, 0x01]
        )  # SCREENTYPE_WORKOUT, SCREENVALUEWORKOUT_PREPARETOROWWORKOUT
        pm_screen_full = bytearray([pm_screen_cmd, 0x02]) + screen_data
        screen_cmd = self._build_long_command(
            CSAFECommands.SETPMCFG_CMD.value, pm_screen_full
        )

        return self.send_command(
            [time_cmd, type_wrapped_cmd, split_cmd, program_cmd, screen_cmd]
        )

    def terminate_workout(self):
        """Terminate the current workout."""
        wrapper_cmd = CSAFECommands.SETPMCFG_CMD.value
        pm_cmd = 0x13  # CSAFE_PM_SET_SCREENSTATE
        screen_data = bytearray(
            [0x01, 0x02]
        )  # SCREENTYPE_WORKOUT, SCREENVALUEWORKOUT_TERMINATEWORKOUT
        pm_cmd_full = bytearray([pm_cmd, 0x02]) + screen_data
        wrapped_cmd = self._build_long_command(wrapper_cmd, pm_cmd_full)
        return self.send_command([wrapped_cmd])

    def get_stroke_state(self):
        """Get the current stroke state."""
        wrapper_cmd = CSAFECommands.SETUSERCFG1_CMD.value
        pm_cmd = CSAFECommands.PM_GET_STROKESTATE.value
        wrapped_cmd = self._build_long_command(wrapper_cmd, bytearray([pm_cmd]))
        return self.send_command([wrapped_cmd])


def print_response_info(response):
    """Pretty print a response object."""
    print(f"Status: {response['status']:02X}")
    print(f"Frame Count: {response['frame_count']}")
    print(f"Previous Frame Status: {response['prev_frame_status']}")
    print(f"State: {response['state']}")

    for i, resp in enumerate(response["responses"]):
        print(f"Response {i + 1}:")
        print(f"  Command: {resp['command']:02X}")
        print(f"  Data: {' '.join(f'{b:02X}' for b in resp['data'])}")

        # Try to interpret some common responses
        if resp["command"] == CSAFECommands.GETVERSION_CMD.value:
            if len(resp["data"]) >= 7:
                mfg_id = resp["data"][0]
                cid = resp["data"][1]
                model = resp["data"][2]
                hw_version = (resp["data"][4] << 8) | resp["data"][3]
                sw_version = (resp["data"][6] << 8) | resp["data"][5]
                print(f"  Version Info:")
                print(f"    Manufacturer ID: {mfg_id}")
                print(f"    CID: {cid}")
                print(f"    Model: {model}")
                print(f"    HW Version: {hw_version}")
                print(f"    SW Version: {sw_version}")
        elif resp["command"] == CSAFECommands.GETSERIAL_CMD.value:
            if len(resp["data"]) >= 9:
                serial = "".join(chr(b) for b in resp["data"])
                print(f"  Serial Number: {serial}")


# Example usage
if __name__ == "__main__":
    try:
        pm = C2PerformanceMonitor()
        pm.connect()

        print("Getting PM status...")
        status_resp = pm.get_status()
        print_response_info(status_resp)

        print("\nGetting PM version...")
        version_resp = pm.get_version()
        print_response_info(version_resp)

        print("\nGetting PM serial number...")
        serial_resp = pm.get_serial()
        print_response_info(serial_resp)

        print("\nSetting up a Just Row workout...")
        workout_resp = pm.set_workout_just_row()
        print_response_info(workout_resp)

        print("\nMonitoring PM for 10 seconds...")
        start_time = time.time()
        while time.time() - start_time < 10:
            status_resp = pm.get_status()
            stroke_state_resp = pm.get_stroke_state()

            # Get the state value from status response
            state_value = status_resp["state"]
            state_name = "Unknown"
            if state_value == 0x00:
                state_name = "Error"
            elif state_value == 0x01:
                state_name = "Ready"
            elif state_value == 0x02:
                state_name = "Idle"
            elif state_value == 0x03:
                state_name = "Have ID"
            elif state_value == 0x05:
                state_name = "In Use"
            elif state_value == 0x06:
                state_name = "Pause"
            elif state_value == 0x07:
                state_name = "Finish"

            # Extract stroke state if available
            stroke_state = "Unknown"
            if len(stroke_state_resp["responses"]) > 0:
                if len(stroke_state_resp["responses"][0]["data"]) > 0:
                    stroke_state_value = stroke_state_resp["responses"][0]["data"][0]
                    if stroke_state_value == 0:
                        stroke_state = "Waiting for wheel to reach min speed"
                    elif stroke_state_value == 1:
                        stroke_state = "Waiting for wheel to accelerate"
                    elif stroke_state_value == 2:
                        stroke_state = "Driving"
                    elif stroke_state_value == 3:
                        stroke_state = "Dwelling after drive"
                    elif stroke_state_value == 4:
                        stroke_state = "Recovery"

            print(f"PM State: {state_name}, Stroke State: {stroke_state}")
            time.sleep(1)

        print("\nTerminating workout...")
        term_resp = pm.terminate_workout()
        print_response_info(term_resp)

    except Exception as e:
        print(f"Error: {e}")
    finally:
        if "pm" in locals():
            pm.disconnect()
        print("Disconnected from PM")
