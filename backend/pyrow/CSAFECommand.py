from enum import Enum, auto

class FrameFlag(Enum):
    EXTENDED_FRAME_START = 0xF0
    STANDARD_FRAME_START = 0xF1
    STOP_FRAME = 0xF2
    BYTE_STUFFING = 0xF3

class CommandType(Enum):
    SHORT = auto()
    LONG = auto()
    PM3_SHORT = auto()
    PM3_LONG = auto()

class CSAFECommand:
    def __init__(self, name, code, params, cmd_type, pm3_code=None):
        self.name = name
        self.code = code
        self.params = params
        self.cmd_type = cmd_type
        self.pm3_code = pm3_code

class CSAFECommandSet:
    def __init__(self):
        self.commands = {}

    def add_command(self, command):
        self.commands[command.name] = command

    def get_command(self, name):
        cmd = self.commands[name]
        return [cmd.pm3_code, [cmd.code, cmd.params]] if cmd.pm3_code else [cmd.code, cmd.params]

cmds = CSAFECommandSet()

# Short Commands
short_commands = [
    ("GETSTATUS", 0x80), ("RESET", 0x81), ("GOIDLE", 0x82), ("GOHAVEID", 0x83),
    ("GOINUSE", 0x85), ("GOFINISHED", 0x86), ("GOREADY", 0x87), ("BADID", 0x88),
    ("GETVERSION", 0x91), ("GETID", 0x92), ("GETUNITS", 0x93), ("GETSERIAL", 0x94),
    ("GETODOMETER", 0x9B), ("GETERRORCODE", 0x9C), ("GETTWORK", 0xA0),
    ("GETHORIZONTAL", 0xA1), ("GETCALORIES", 0xA3), ("GETPROGRAM", 0xA4),
    ("GETPACE", 0xA6), ("GETCADENCE", 0xA7), ("GETUSERINFO", 0xAB),
    ("GETHRCUR", 0xB0), ("GETPOWER", 0xB4)
]

for name, code in short_commands:
    cmds.add_command(CSAFECommand(f"CSAFE_{name}_CMD", code, [], CommandType.SHORT))

# Long Commands
long_commands = [
    ("AUTOUPLOAD", 0x01, [1]),
    ("IDDIGITS", 0x10, [1]),
    ("SETTIME", 0x11, [1, 1, 1]),
    ("SETDATE", 0x12, [1, 1, 1]),
    ("SETTIMEOUT", 0x13, [1]),
    ("SETUSERCFG1", 0x1A, [0]),
    ("SETTWORK", 0x20, [1, 1, 1]),
    ("SETHORIZONTAL", 0x21, [2, 1]),
    ("SETCALORIES", 0x23, [2]),
    ("SETPROGRAM", 0x24, [1, 1]),
    ("SETPOWER", 0x34, [2, 1]),
    ("GETCAPS", 0x70, [1])
]

for name, code, params in long_commands:
    cmds.add_command(CSAFECommand(f"CSAFE_{name}_CMD", code, params, CommandType.LONG))

# PM3 Specific Short Commands
pm3_short_commands = [
    ("GET_WORKOUTTYPE", 0x89),
    ("GET_DRAGFACTOR", 0xC1),
    ("GET_STROKESTATE", 0xBF),
    ("GET_WORKTIME", 0xA0),
    ("GET_WORKDISTANCE", 0xA3),
    ("GET_ERRORVALUE", 0xC9),
    ("GET_WORKOUTSTATE", 0x8D),
    ("GET_WORKOUTINTERVALCOUNT", 0x9F),
    ("GET_INTERVALTYPE", 0x8E),
    ("GET_RESTTIME", 0xCF)
]

for name, code in pm3_short_commands:
    cmds.add_command(CSAFECommand(f"CSAFE_PM_{name}", code, [], CommandType.PM3_SHORT, 0x1A))

# PM3 Specific Long Commands
pm3_long_commands = [
    ("SET_SPLITDURATION", 0x05, [1, 4]),
    ("GET_FORCEPLOTDATA", 0x6B, [1]),
    ("SET_SCREENERRORMODE", 0x27, [1]),
    ("GET_HEARTBEATDATA", 0x6C, [1])
]

for name, code, params in pm3_long_commands:
    cmds.add_command(CSAFECommand(f"CSAFE_PM_{name}", code, params, CommandType.PM3_LONG, 0x1A))
