# Copied largely from:
# https://docs.aws.amazon.com/code-samples/latest/catalog/python-signv4-v4-signing-get-post.py.html

import datetime
import hashlib
import hmac
import urllib.parse
from dataclasses import dataclass
from typing import Optional

import boto3


def get_aws_credentials(region_name=None):
    """Extract AWS access keys from a boto session"""
    return (
        boto3.Session(region_name=region_name)
        .get_credentials()
        .get_frozen_credentials()
    )


@dataclass
class AWSV4SignParameters:
    """Parameters for AWS SigV4 signing"""

    service: str  # dynamodb
    content_type: str  # application/x-amz-json-1.0
    request_body: bytes  # <JSON payload, UTF-8 encoded>
    method: str = "POST"  # POST
    path: str = "/"  # /
    amz_target: Optional[str] = None  # DynamoDB_20120810.CreateTable
    host: str = ""  # dynamodb.us-west-2.amazonaws.com
    region_name: str = ""  # us-west-2

    def __post_init__(self):
        if not self.region_name:
            region_name = boto3.Session().region_name
            if not region_name:
                raise Exception("Unable to determine AWS region")
            self.region_name = region_name
        if not self.host:
            self.host = f"{self.service}.{self.region_name}.amazonaws.com"


def sign(key: bytes, msg: bytes):
    """Sign a message with SHA-256"""
    return hmac.new(key, msg, hashlib.sha256).digest()


def get_signature(*, key: str, date_stamp: str, region_name: str, service: str):
    """Get the sigature as required by AWS SigV4"""
    k_date = sign((b"AWS4" + key.encode()), date_stamp.encode())
    k_region = sign(k_date, region_name.encode())
    k_service = sign(k_region, service.encode())
    k_signing = sign(k_service, b"aws4_request")
    return k_signing


def get_awsv4_http_headers_for_request_with_body(parameters: AWSV4SignParameters):
    """Get SigV4 signed headers that can be included with HTTPS requests to SigV4 protected AWS resources"""

    # Create a date for headers and the credential string
    now = datetime.datetime.utcnow()
    amz_date = now.strftime("%Y%m%dT%H%M%SZ")
    date_stamp = now.strftime("%Y%m%d")  # Date w/o time, used in credential scope

    # ************* TASK 1: CREATE A CANONICAL REQUEST *************
    # http://docs.aws.amazon.com/general/latest/gr/sigv4-create-canonical-request.html

    # Step 1 is to define the verb (GET, POST, etc.)--already done.

    # Step 2: Create canonical URI--the part of the URI from domain to query
    # string (use '/' if no path)
    canonical_uri = parameters.path

    ## Step 3: Create the canonical query string. In this example, request
    # parameters are passed in the body of the request and the query string
    # is blank.
    canonical_querystring = ""

    # Step 4: Create the canonical headers. Header names must be trimmed
    # and lowercase, and sorted in code point order from low to high.
    # Note that there is a trailing \n.
    canonical_headers_components = [
        f"content-type:{parameters.content_type}",
        f"host:{parameters.host}",
        f"x-amz-date:{amz_date}",
    ]
    if parameters.amz_target:
        canonical_headers_components.append(f"x-amz-target:{parameters.amz_target}")
    canonical_headers = "\n".join(canonical_headers_components) + "\n"

    # Step 5: Create the list of signed headers. This lists the headers
    # in the canonical_headers list, delimited with ";" and in alpha order.
    # Note: The request can include any headers; canonical_headers and
    # signed_headers include those that you want to be included in the
    # hash of the request. "Host" and "x-amz-date" are always required.
    signed_headers = "content-type;host;x-amz-date"
    if parameters.amz_target:
        signed_headers += ";x-amz-target"

    # Step 6: Create payload hash.
    payload_hash = hashlib.sha256(parameters.request_body).hexdigest()

    # Step 7: Combine elements to create canonical request
    canonical_request = "\n".join(
        [
            parameters.method,
            canonical_uri,
            canonical_querystring,
            canonical_headers,
            signed_headers,
            payload_hash,
        ]
    )

    # ************* TASK 2: CREATE THE STRING TO SIGN *************
    # Match the algorithm to the hashing algorithm you use, either SHA-1 or
    # SHA-256 (recommended)
    algorithm = "AWS4-HMAC-SHA256"
    credential_scope = "/".join(
        [date_stamp, parameters.region_name, parameters.service, "aws4_request"]
    )
    string_to_sign = "\n".join(
        [
            algorithm,
            amz_date,
            credential_scope,
            hashlib.sha256(canonical_request.encode("utf-8")).hexdigest(),
        ]
    )

    # ************* TASK 3: CALCULATE THE SIGNATURE *************
    # Create the signing key using the function defined above.
    credentials = get_aws_credentials(region_name=parameters.region_name)
    signing_key = get_signature(
        key=credentials.secret_key,
        date_stamp=date_stamp,
        region_name=parameters.region_name,
        service=parameters.service,
    )

    # Sign the string_to_sign using the signing_key
    signature = hmac.new(
        signing_key, (string_to_sign).encode("utf-8"), hashlib.sha256
    ).hexdigest()

    # ************* TASK 4: ADD SIGNING INFORMATION TO THE REQUEST *************
    # Put the signature information in a header named Authorization.
    authorization_header = f"{algorithm} Credential={credentials.access_key}/{credential_scope}, SignedHeaders={signed_headers}, Signature={signature}"

    # Assemble all headers and return to caller
    headers = {
        "Content-Type": parameters.content_type,
        "X-Amz-Date": amz_date,
        "Authorization": authorization_header,
    }
    if parameters.amz_target:
        headers["X-Amz-Target"] = parameters.amz_target
    if credentials.token:
        headers["X-Amz-Security-Token"] = credentials.token

    return headers


def get_awsv4_appsync_headers(appsync_url: str, request_body: bytes):
    """Get SigV4 signed headers that can be included with HTTPS requests to AppSync"""
    appsync_url_parsed = urllib.parse.urlparse(appsync_url)
    if not appsync_url_parsed.hostname:
        raise Exception("Invalid AppSync URL")
    return get_awsv4_http_headers_for_request_with_body(
        AWSV4SignParameters(
            service="appsync",
            content_type="application/json",
            request_body=request_body,
            path=appsync_url_parsed.path,
            host=appsync_url_parsed.hostname,
        )
    )


if __name__ == "__main__":
    # Run test - set APPSYNC_URL environment variable before running
    import os
    test_url = os.environ.get("APPSYNC_URL", "")
    if test_url:
        print(
            get_awsv4_appsync_headers(
                test_url,
                b"test",
            )
        )
    else:
        print("Set APPSYNC_URL environment variable to run test")
