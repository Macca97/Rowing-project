#!/bin/bash

SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" &>/dev/null && pwd)
set -a # export all variables declared below, so they can be used in the Python code

# Connect to AWS (optional)
AWS_DEFAULT_REGION=ap-southeast-2
. "${SCRIPT_DIR}/aws-creds.sh" # This loads the AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY variables from the file


exec python3 "${SCRIPT_DIR}/server.py"
