import pyrow
import time
from awscrt import mqtt5, io, auth
from awsiot import mqtt_connection_builder


global mqtt_connection


def connection_setup():
    # global mqtt_connection
    endpoint = os.getenv(
        "AWS_IOT_ENDPOINT", ""
    )
    client_id = os.getenv("AWS_IOT_CLIENT_ID", f"rowdata-{str(uuid.uuid4())}")
    credentials_provider = auth.AwsCredentialsProvider.new_default_chain()

    mqtt_connection = mqtt_connection_builder.websockets_with_default_aws_signing(
        endpoint=endpoint,
        region=endpoint.split(".")[2],
        credentials_provider=credentials_provider,
        # http_proxy_options=proxy_options,
        # on_connection_interrupted=on_connection_interrupted,
        # on_connection_resumed=on_connection_resumed,
        client_id=client_id,
        clean_session=False,
        keep_alive_secs=30,
    )

    # return mqtt_connection


# def init_aws_iot():
#     global aws_iot_client

#     try:


#         if endpoint:
#             aws_iot_client = AWSIoTClient(endpoint=endpoint, client_id=client_id)
#             return True
#         return False
#     except Exception as e:
#         print(f"Error initializing AWS IoT client: {e}")
#         aws_iot_client = None
#         return False


if __name__ == "__main__":
    connection_setup()

    # #Connecting to erg
    # ergs = list(pyrow.find())
    # if len(ergs) == 0:
    #     exit("No ergs found.")

    # erg = pyrow.pyrow(ergs[0])
    # print "Connected to erg."

    # #Open and prepare file
    # write_file = open('workout.csv', 'w')
    # write_file.write('Time, Distance, SPM, Pace, Force Plot\n')

    # #Loop until workout has begun
    # workout = erg.get_workout()
    # print "Waiting for workout to start ..."
    # while workout['state'] == 0:
    #     time.sleep(1)
    #     workout = erg.get_workout()
    # print "Workout has begun"

    # #Loop until workout ends
    # while workout['state'] == 1:

    #     forceplot = erg.get_force_plot()
    #     #Loop while waiting for drive
    #     while forceplot['strokestate'] != 2 and workout['state'] == 1:
    #         #ToDo: sleep?
    #         forceplot = erg.get_force_plot()
    #         workout = erg.get_workout()

    #     #Record force data during the drive
    #     force = forceplot['forceplot'] #start of pull (when strokestate first changed to 2)
    #     monitor = erg.get_monitor() #get monitor data for start of stroke
    #     #Loop during drive
    #     while forceplot['strokestate'] == 2:
    #         #ToDo: sleep?
    #         forceplot = erg.get_force_plot()
    #         force.extend(forceplot['forceplot'])

    #     forceplot = erg.get_force_plot()
    #     force.extend(forceplot['forceplot'])

    #     #Write data to write_file
    #     workoutdata = str(monitor['time']) + "," + str(monitor['distance']) + "," + \
    #         str(monitor['spm']) + "," + str(monitor['pace']) + ","

    #     forcedata = ",".join([str(f) for f in force])
    #     write_file.write(workoutdata + forcedata + '\n')

    #     #Get workout conditions
    #     workout = erg.get_workout()

    # write_file.close()
    # print "Workout has ended"
