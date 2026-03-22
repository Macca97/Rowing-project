# ToDo: change print statments to proper errors
# from .csafe_dic import csafe_dic


# Unique Frame Flags
Extended_Frame_Start_Flag = 0xF0
Standard_Frame_Start_Flag = 0xF1
Stop_Frame_Flag = 0xF2
Byte_Stuffing_Flag = 0xF3

# cmds['COMMAND_NAME'] = [0xCmd_Id, [Bytes, ...]]

cmds = {}

# Short Commands
cmds["CSAFE_GETSTATUS_CMD"] = [0x80, []]
cmds["CSAFE_RESET_CMD"] = [0x81, []]
cmds["CSAFE_GOIDLE_CMD"] = [0x82, []]
cmds["CSAFE_GOHAVEID_CMD"] = [0x83, []]
cmds["CSAFE_GOINUSE_CMD"] = [0x85, []]
cmds["CSAFE_GOFINISHED_CMD"] = [0x86, []]
cmds["CSAFE_GOREADY_CMD"] = [0x87, []]
cmds["CSAFE_BADID_CMD"] = [0x88, []]
cmds["CSAFE_GETVERSION_CMD"] = [0x91, []]
cmds["CSAFE_GETID_CMD"] = [0x92, []]
cmds["CSAFE_GETUNITS_CMD"] = [0x93, []]
cmds["CSAFE_GETSERIAL_CMD"] = [0x94, []]
cmds["CSAFE_GETODOMETER_CMD"] = [0x9B, []]
cmds["CSAFE_GETERRORCODE_CMD"] = [0x9C, []]
cmds["CSAFE_GETTWORK_CMD"] = [0xA0, []]
cmds["CSAFE_GETHORIZONTAL_CMD"] = [0xA1, []]
cmds["CSAFE_GETCALORIES_CMD"] = [0xA3, []]
cmds["CSAFE_GETPROGRAM_CMD"] = [0xA4, []]
cmds["CSAFE_GETPACE_CMD"] = [0xA6, []]
cmds["CSAFE_GETCADENCE_CMD"] = [0xA7, []]
cmds["CSAFE_GETUSERINFO_CMD"] = [0xAB, []]
cmds["CSAFE_GETHRCUR_CMD"] = [0xB0, []]
cmds["CSAFE_GETPOWER_CMD"] = [0xB4, []]

# Long Commands
cmds["CSAFE_AUTOUPLOAD_CMD"] = [
    0x01,
    [
        1,
    ],
]  # Configuration (no affect)
cmds["CSAFE_IDDIGITS_CMD"] = [
    0x10,
    [
        1,
    ],
]  # Number of Digits
cmds["CSAFE_SETTIME_CMD"] = [0x11, [1, 1, 1]]  # Hour, Minute, Seconds
cmds["CSAFE_SETDATE_CMD"] = [0x12, [1, 1, 1]]  # Year, Month, Day
cmds["CSAFE_SETTIMEOUT_CMD"] = [
    0x13,
    [
        1,
    ],
]  # State Timeout
cmds["CSAFE_SETUSERCFG1_CMD"] = [
    0x1A,
    [
        0,
    ],
]  # PM3 Specific Command (length computed)
cmds["CSAFE_SETTWORK_CMD"] = [0x20, [1, 1, 1]]  # Hour, Minute, Seconds
cmds["CSAFE_SETHORIZONTAL_CMD"] = [0x21, [2, 1]]  # Distance, Units
cmds["CSAFE_SETCALORIES_CMD"] = [
    0x23,
    [
        2,
    ],
]  # Total Calories
cmds["CSAFE_SETPROGRAM_CMD"] = [0x24, [1, 1]]  # Workout ID, N/A
cmds["CSAFE_SETPOWER_CMD"] = [0x34, [2, 1]]  # Stroke Watts, Units
cmds["CSAFE_GETCAPS_CMD"] = [
    0x70,
    [
        1,
    ],
]  # Capability Code

# PM3 Specific Short Commands
cmds["CSAFE_PM_GET_WORKOUTTYPE"] = [0x89, [], 0x1A]
cmds["CSAFE_PM_GET_DRAGFACTOR"] = [0xC1, [], 0x1A]
cmds["CSAFE_PM_GET_STROKESTATE"] = [0xBF, [], 0x1A]
cmds["CSAFE_PM_GET_WORKTIME"] = [0xA0, [], 0x1A]
cmds["CSAFE_PM_GET_WORKDISTANCE"] = [0xA3, [], 0x1A]
cmds["CSAFE_PM_GET_ERRORVALUE"] = [0xC9, [], 0x1A]
cmds["CSAFE_PM_GET_WORKOUTSTATE"] = [0x8D, [], 0x1A]
cmds["CSAFE_PM_GET_WORKOUTINTERVALCOUNT"] = [0x9F, [], 0x1A]
cmds["CSAFE_PM_GET_INTERVALTYPE"] = [0x8E, [], 0x1A]
cmds["CSAFE_PM_GET_RESTTIME"] = [0xCF, [], 0x1A]

# PM3 Specific Long Commands
cmds["CSAFE_PM_SET_SPLITDURATION"] = [
    0x05,
    [1, 4],
    0x1A,
]  # Time(0)/Distance(128), Duration
cmds["CSAFE_PM_GET_FORCEPLOTDATA"] = [
    0x6B,
    [
        1,
    ],
    0x1A,
]  # Block Length
cmds["CSAFE_PM_SET_SCREENERRORMODE"] = [
    0x27,
    [
        1,
    ],
    0x1A,
]  # Disable(0)/Enable(1)
cmds["CSAFE_PM_GET_HEARTBEATDATA"] = [
    0x6C,
    [
        1,
    ],
    0x1A,
]  # Block Length


# resp[0xCmd_Id] = [COMMAND_NAME, [Bytes, ...]]
# negative number for ASCII
# use absolute max number for variable, (getid & getcaps)
resp = {}

# Response Data to Short Commands
resp[0x80] = [
    "CSAFE_GETSTATUS_CMD",
    [
        0,
    ],
]  # Status
resp[0x81] = [
    "CSAFE_RESET_CMD",
    [
        0,
    ],
]
resp[0x82] = [
    "CSAFE_GOIDLE_CMD",
    [
        0,
    ],
]
resp[0x83] = [
    "CSAFE_GOHAVEID_CMD",
    [
        0,
    ],
]
resp[0x85] = [
    "CSAFE_GOINUSE_CMD",
    [
        0,
    ],
]
resp[0x86] = [
    "CSAFE_GOFINISHED_CMD",
    [
        0,
    ],
]
resp[0x87] = [
    "CSAFE_GOREADY_CMD",
    [
        0,
    ],
]
resp[0x88] = [
    "CSAFE_BADID_CMD",
    [
        0,
    ],
]
resp[0x91] = [
    "CSAFE_GETVERSION_CMD",
    [1, 1, 1, 2, 2],
]  # Mfg ID, CID, Model, HW Version, SW Version
resp[0x92] = [
    "CSAFE_GETID_CMD",
    [
        -5,
    ],
]  # ASCII Digit (variable)
resp[0x93] = [
    "CSAFE_GETUNITS_CMD",
    [
        1,
    ],
]  # Units Type
resp[0x94] = [
    "CSAFE_GETSERIAL_CMD",
    [
        -9,
    ],
]  # ASCII Serial Number
resp[0x9B] = ["CSAFE_GETODOMETER_CMD", [4, 1]]  # Distance, Units Specifier
resp[0x9C] = [
    "CSAFE_GETERRORCODE_CMD",
    [
        3,
    ],
]  # Error Code
resp[0xA0] = ["CSAFE_GETTWORK_CMD", [1, 1, 1]]  # Hours, Minutes, Seconds
resp[0xA1] = ["CSAFE_GETHORIZONTAL_CMD", [2, 1]]  # Distance, Units Specifier
resp[0xA3] = [
    "CSAFE_GETCALORIES_CMD",
    [
        2,
    ],
]  # Total Calories
resp[0xA4] = [
    "CSAFE_GETPROGRAM_CMD",
    [
        1,
    ],
]  # Program Number
resp[0xA6] = ["CSAFE_GETPACE_CMD", [2, 1]]  # Stroke Pace, Units Specifier
resp[0xA7] = ["CSAFE_GETCADENCE_CMD", [2, 1]]  # Stroke Rate, Units Specifier
resp[0xAB] = [
    "CSAFE_GETUSERINFO_CMD",
    [2, 1, 1, 1],
]  # Weight, Units Specifier, Age, Gender
resp[0xB0] = [
    "CSAFE_GETHRCUR_CMD",
    [
        1,
    ],
]  # Beats/Min
resp[0xB4] = ["CSAFE_GETPOWER_CMD", [2, 1]]  # Stroke Watts

# Response Data to Long Commands
resp[0x01] = [
    "CSAFE_AUTOUPLOAD_CMD",
    [
        0,
    ],
]
resp[0x10] = [
    "CSAFE_IDDIGITS_CMD",
    [
        0,
    ],
]
resp[0x11] = [
    "CSAFE_SETTIME_CMD",
    [
        0,
    ],
]
resp[0x12] = [
    "CSAFE_SETDATE_CMD",
    [
        0,
    ],
]
resp[0x13] = [
    "CSAFE_SETTIMEOUT_CMD",
    [
        0,
    ],
]
resp[0x1A] = [
    "CSAFE_SETUSERCFG1_CMD",
    [
        0,
    ],
]  # PM3 Specific Command ID
resp[0x20] = [
    "CSAFE_SETTWORK_CMD",
    [
        0,
    ],
]
resp[0x21] = [
    "CSAFE_SETHORIZONTAL_CMD",
    [
        0,
    ],
]
resp[0x23] = [
    "CSAFE_SETCALORIES_CMD",
    [
        0,
    ],
]
resp[0x24] = [
    "CSAFE_SETPROGRAM_CMD",
    [
        0,
    ],
]
resp[0x34] = [
    "CSAFE_SETPOWER_CMD",
    [
        0,
    ],
]
resp[0x70] = [
    "CSAFE_GETCAPS_CMD",
    [
        11,
    ],
]  # Depended on Capability Code (variable)

# Response Data to PM3 Specific Short Commands
resp[0x1A89] = [
    "CSAFE_PM_GET_WORKOUTTYPE",
    [
        1,
    ],
]  # Workout Type
resp[0x1AC1] = [
    "CSAFE_PM_GET_DRAGFACTOR",
    [
        1,
    ],
]  # Drag Factor
resp[0x1ABF] = [
    "CSAFE_PM_GET_STROKESTATE",
    [
        1,
    ],
]  # Stroke State
# Work Time (seconds * 100), Fractional Work Time (1/100)
resp[0x1AA0] = ["CSAFE_PM_GET_WORKTIME", [4, 1]]
# Work Distance (meters * 10), Fractional Work Distance (1/10)
resp[0x1AA3] = ["CSAFE_PM_GET_WORKDISTANCE", [4, 1]]
resp[0x1AC9] = [
    "CSAFE_PM_GET_ERRORVALUE",
    [
        2,
    ],
]  # Error Value
resp[0x1A8D] = [
    "CSAFE_PM_GET_WORKOUTSTATE",
    [
        1,
    ],
]  # Workout State
resp[0x1A9F] = [
    "CSAFE_PM_GET_WORKOUTINTERVALCOUNT",
    [
        1,
    ],
]  # Workout Interval Count
resp[0x1A8E] = [
    "CSAFE_PM_GET_INTERVALTYPE",
    [
        1,
    ],
]  # Interval Type
resp[0x1ACF] = [
    "CSAFE_PM_GET_RESTTIME",
    [
        2,
    ],
]  # Rest Time

# Response Data to PM3 Specific Long Commands
resp[0x1A05] = [
    "CSAFE_PM_SET_SPLITDURATION",
    [
        0,
    ],
]  # No variables returned !! double check
resp[0x1A6B] = [
    "CSAFE_PM_GET_FORCEPLOTDATA",
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
]  # Bytes read, data ...
resp[0x1A27] = [
    "CSAFE_PM_SET_SCREENERRORMODE",
    [
        0,
    ],
]  # No variables returned !! double check
resp[0x1A6C] = [
    "CSAFE_PM_GET_HEARTBEATDATA",
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
]  # Bytes read, data ...


def __int2bytes(numbytes, integer):
    if not 0 <= integer <= 2 ** (8 * numbytes):
        print("Integer is outside the allowable range")

    byte = []
    for k in range(numbytes):
        calcbyte = (integer >> (8 * k)) & 0xFF
        byte.append(calcbyte)

    return byte


def __bytes2int(raw_bytes):
    num_bytes = len(raw_bytes)
    integer = 0

    for k in range(num_bytes):
        integer = (raw_bytes[k] << (8 * k)) | integer

    return integer


def __bytes2ascii(raw_bytes):
    word = ""
    for letter in raw_bytes:
        word += chr(letter)

    return word


# for sending
def write(arguments):
    # priming variables
    i = 0
    message = []
    wrapper = 0
    wrapped = []
    maxresponse = 3  # start & stop flag & status

    # loop through all arguments
    while i < len(arguments):
        arg = arguments[i]
        cmdprop = cmds[arg]
        command = []

        # load variables if command is a Long Command
        if len(cmdprop[1]) != 0:
            for varbytes in cmdprop[1]:
                i += 1
                intvalue = arguments[i]
                value = __int2bytes(varbytes, intvalue)
                command.extend(value)

            # data byte count
            cmdbytes = len(command)
            command.insert(0, cmdbytes)

        # add command id
        command.insert(0, cmdprop[0])

        # closes wrapper if required
        if len(wrapped) > 0 and (len(cmdprop) < 3 or cmdprop[2] != wrapper):
            wrapped.insert(0, len(wrapped))  # data byte count for wrapper
            wrapped.insert(0, wrapper)  # wrapper command id
            message.extend(wrapped)  # adds wrapper to message
            wrapped = []
            wrapper = 0

        # create or extend wrapper
        if len(cmdprop) == 3:  # checks if command needs a wrapper
            if wrapper == cmdprop[2]:  # checks if currently in the same wrapper
                wrapped.extend(command)
            else:  # creating a new wrapper
                wrapped = command
                wrapper = cmdprop[2]
                maxresponse += 2

            command = []  # clear command to prevent it from getting into message

        # max message length
        cmdid = cmdprop[0] | (wrapper << 8)
        # double return to account for stuffing
        maxresponse += abs(sum(resp[cmdid][1])) * 2 + 1

        # add completed command to final message
        message.extend(command)

        i += 1

    # closes wrapper if message ended on it
    if len(wrapped) > 0:
        wrapped.insert(0, len(wrapped))  # data byte count for wrapper
        wrapped.insert(0, wrapper)  # wrapper command id
        message.extend(wrapped)  # adds wrapper to message

    # prime variables
    checksum = 0x0
    j = 0

    # checksum and byte stuffing
    while j < len(message):
        # calculate checksum
        checksum = checksum ^ message[j]

        # byte stuffing
        if 0xF0 <= message[j] <= 0xF3:
            message.insert(j, Byte_Stuffing_Flag)
            j += 1
            message[j] = message[j] & 0x3

        j += 1

    # add checksum to end of message
    message.append(checksum)

    # start & stop frames
    message.insert(0, Standard_Frame_Start_Flag)
    message.append(Stop_Frame_Flag)

    # check for frame size (96 bytes)
    if len(message) > 96:
        print("Message is too long: " + len(message))

    # report IDs
    maxmessage = max(len(message) + 1, maxresponse)

    if maxmessage <= 21:
        message.insert(0, 0x01)
        message += [0] * (21 - len(message))
    elif (len(message) + 1) <= 121:
        message.insert(0, 0x02)
        message += [0] * (121 - len(message))
        if maxresponse > 121:
            print(
                "Response may be too long to recieve.  Max possible length "
                + str(maxresponse)
            )
    else:
        print("Message too long.  Message length " + str(len(message)))
        message = []

    return message


def __check_message(message):
    # prime variables
    i = 0
    checksum = 0

    # checksum and unstuff
    while i < len(message):
        # byte unstuffing
        if message[i] == Byte_Stuffing_Flag:
            stuffvalue = message.pop(i + 1)
            message[i] = 0xF0 | stuffvalue

        # calculate checksum
        checksum = checksum ^ message[i]

        i = i + 1

    # checks checksum
    if checksum != 0:
        print("Checksum error")
        return []

    # remove checksum from  end of message
    del message[-1]

    return message


# for recieving!!
def read(transmission):
    # prime variables
    message = []
    stopfound = False

    # reportid = transmission[0]
    startflag = transmission[1]

    if startflag == Extended_Frame_Start_Flag:
        # destination = transmission[2]
        # source = transmission[3]
        j = 4
    elif startflag == Standard_Frame_Start_Flag:
        j = 2
    else:
        print("No Start Flag found.")
        return []

    while j < len(transmission):
        if transmission[j] == Stop_Frame_Flag:
            stopfound = True
            break
        message.append(transmission[j])
        j += 1

    if not stopfound:
        print("No Stop Flag found.")
        return []

    message = __check_message(message)
    status = message.pop(0)

    # prime variables
    response = {
        "CSAFE_GETSTATUS_CMD": [
            status,
        ]
    }
    k = 0
    wrapend = -1
    wrapper = 0x0

    # loop through complete frames
    while k < len(message):
        result = []

        # get command name
        msgcmd = message[k]
        if k <= wrapend:
            msgcmd = wrapper | msgcmd  # check if still in wrapper
        msgprop = resp[msgcmd]
        k = k + 1

        # get data byte count
        bytecount = message[k]
        k = k + 1

        # if wrapper command then gets command in wrapper
        if msgprop[0] == "CSAFE_SETUSERCFG1_CMD":
            wrapper = message[k - 2] << 8
            wrapend = k + bytecount - 1
            if bytecount:  # If wrapper length != 0
                msgcmd = wrapper | message[k]
                msgprop = resp[msgcmd]
                k = k + 1
                bytecount = message[k]
                k = k + 1

        # special case for capability code, response lengths differ based off capability code
        if msgprop[0] == "CSAFE_GETCAPS_CMD":
            msgprop[1] = [
                1,
            ] * bytecount

        # special case for get id, response length is variable
        if msgprop[0] == "CSAFE_GETID_CMD":
            msgprop[1] = [
                (-bytecount),
            ]

        # checking that the recieved data byte is the expected length, sanity check
        if abs(sum(msgprop[1])) != 0 and bytecount != abs(sum(msgprop[1])):
            print("Warning: bytecount is an unexpected length")

        # extract values
        for numbytes in msgprop[1]:
            raw_bytes = message[k : k + abs(numbytes)]
            value = (
                __bytes2int(raw_bytes) if numbytes >= 0 else __bytes2ascii(raw_bytes)
            )
            result.append(value)
            k = k + abs(numbytes)

        response[msgprop[0]] = result

    return response
