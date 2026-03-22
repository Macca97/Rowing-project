import os
import time
from pyrow import pyrow

os.environ["PYUSB_DEBUG"] = "debug"

if __name__ == "__main__":
    
    """
    Main script to connect test Concept2 rowing machines (ergs) using pyrow.
    
    This script:
    1. Finds all available ergs
    2. Connects to the first available erg
    3. Sets up a 100m workout
    4. Monitors the workout progress and dumps out.
    

    """
    
    pyrow.find_all()

    ergs = list(pyrow.find())

    if len(ergs) == 0:
        exit("No ergs found.")
    print(ergs[0])
    erg = pyrow.pyrow(ergs[0])
    print(erg.get_erg())
    erg.set_workout(distance=100, split=100)

    workout = erg.get_workout()

    print("Waiting to start ...")
    while workout["state"] == 0:
        time.sleep(1)
        workout = erg.get_workout()

    print("started")
    print(workout)
    # Loop until workout ends
    while workout["state"] != 1:
        monitor = erg.get_monitor()  # get monitor data for start of stroke
        # Loop during drive
        print(monitor)
        # Get workout conditions
        workout = erg.get_workout()
