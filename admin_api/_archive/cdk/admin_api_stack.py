from aws_cdk import (aws_ec2 as ec2, aws_ecs as ecs,
                     aws_ecs_patterns as ecs_patterns, aws_ecr_assets as ecr_assets,
                     Stack, aws_ec2 as ec2, aws_elasticloadbalancingv2 as elb,
                     aws_apigatewayv2 as api_gw, aws_apigatewayv2_integrations as integrations,
                     aws_apigatewayv2_authorizers as authorizers, aws_iam as iam)

from constructs import Construct

class AdminApiStackV2(Stack):
    def __init__(self, scope: Construct, construct_id: str, **kwargs) -> None:
        super().__init__(scope, construct_id, **kwargs)

        vpc = ec2.Vpc(self, "AdminApiVPC", max_azs=3)
        subnet_selection = ec2.SubnetSelection(one_per_az=True)

        cluster = ecs.Cluster(self, "RowAdminApiCluster", vpc=vpc)

        asset = ecr_assets.DockerImageAsset(
            self, "AdminApiDockerImage",
            directory="../container_app" 
        )

        ecs_security_group = ec2.SecurityGroup(self,
            'RowAdminApiECSSG',
            vpc=vpc,
            description='Security Group for Row Admin API',
            security_group_name='RowAdminApiECSSG'
        )

        ecs_patterns.ApplicationLoadBalancedFargateService(self, "RowAdminApiFargateService",
            cluster=cluster,
            cpu=512,
            desired_count=1,
            listener_port=80,
            task_image_options=ecs_patterns.ApplicationLoadBalancedTaskImageOptions(
                image=ecs.ContainerImage.from_docker_image_asset(asset),
                container_port=8080,
                environment={
                    "IOT_ENDPOINT": "",  # Set your IoT endpoint
                    "CLIENT_ID": "admin-api-fargate",
                    "CERT_DIR": "certs",
                    "PUB_TOPICS": "erg1/actions,erg2/actions"      
                }
            ),
            memory_limit_mib=2048,
            public_load_balancer=True,
            security_groups=[ecs_security_group]                                                  
        )

        # load_balancer_security_group = ec2.SecurityGroup(self,
        #     'RowAdminApiLBSG',
        #     vpc=vpc,
        #     description='LoadBalancer Security Group for Row Admin API',
        #     security_group_name='RowAdminApiLBSG'
        # )

        # load_balancer_security_group.add_ingress_rule(
        #     connection=ec2.Port.tcp(80),
        #     peer=ec2.Peer.any_ipv4(),
        #     description='Allow HTTP from anywhere'
        # )

        # application_load_balancer = elb.ApplicationLoadBalancer(self,
        #     'RowAdminApiLB',
        #     security_group=load_balancer_security_group,
        #     vpc=vpc,
        #     vpc_subnets=subnet_selection
        # )

        # target_group=elb.ApplicationTargetGroup(self,
        #     'AdminApiLBListenerTargetGroupFargate',
        #     target_type=elb.TargetType.IP,
        #     protocol=elb.ApplicationProtocol.HTTP,
        #     port=8080,
        #     vpc=vpc,
        #     target_group_name='AdminApiLBListenerTGFargate'
        # )

        # application_load_balancer_listener = elb.ApplicationListener(self,
        #     'ECSALBListener',
        #     load_balancer=application_load_balancer,
        #     protocol=elb.ApplicationProtocol.HTTP,
        #     port=8080,
        #     default_action=elb.ListenerAction.forward(
        #         target_groups=[target_group]
        #     )
        # )

        # vpc_link = api_gw.VpcLink(self,
        #     'APIGW2VpcLinkToPrivateHTTPEndpointRowAdminApi',
        #     vpc=vpc,
        #     subnets=subnet_selection,
        #     vpc_link_name='APIGWVpcLinkHTTPRowAdminApi'
        # )

        # read_api = api_gw.HttpApi(self,
        #     'RowAdminApi',
        #     api_name='RowAdminApi'
        # )

        # read_api_gateway_integration = integrations.HttpAlbIntegration(
        #     'HTTPALBIntegration',
        #     listener=application_load_balancer_listener,
        #     method=api_gw.HttpMethod.ANY,
        #     vpc_link=vpc_link
        # )

        # read_api_gateway_route = api_gw.HttpRoute(self,
        #     'RowAdminApiGatewayRoute',
        #     http_api=read_api,
        #     route_key=api_gw.HttpRouteKey.with_(
        #         path="/{proxy+}",
        #         method=api_gw.HttpMethod.ANY
        #     ),
        #     integration=read_api_gateway_integration
        # )

        # #ECS

        # ecs_task_definition = ecs.FargateTaskDefinition(self,
        #     'RowAdminApiFargateTaskDefinition',
        #     cpu=512,
        #     memory_limit_mib=2048,
        #     task_role=iam.Role(
        #         self,
        #         'ECS-Task-Role',
        #         assumed_by=iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
        #     ),
        #     execution_role=iam.Role(
        #         self,
        #         'ECS-Task-Execution-Role',
        #         assumed_by=iam.ServicePrincipal('ecs-tasks.amazonaws.com'),
        #         managed_policies=[
        #             iam.ManagedPolicy.from_aws_managed_policy_name(
        #                 'service-role/AmazonECSTaskExecutionRolePolicy')
        #         ]
        #     )
        # )

        # ecs_container_definition = ecs.ContainerDefinition(self,
        #     id="RowAdminAPIContainerDef",
        #     task_definition=ecs_task_definition,
        #     image=ecs.ContainerImage.from_docker_image_asset(asset),
        #     container_name='RowAdminAPIContainer',
        #     essential=True,
        #     port_mappings=[
        #         ecs.PortMapping(
        #             container_port=8080,
        #             host_port=8080,
        #             protocol=ecs.Protocol.TCP
        #         )
        #     ],
        #     environment={
        #         "IOT_ENDPOINT": "",  # Set your IoT endpoint
        #         "CLIENT_ID": "admin-api-fargate",
        #         "CERT_DIR": "certs",
        #         "PUB_TOPICS": "erg1/actions,er2/actions"
        #     }
        # )

        # ecs_service = ecs.FargateService(self,
        #     'RowAdminApiFargateService',
        #     task_definition=ecs_task_definition,
        #     security_groups=[ecs_security_group],
        #     vpc_subnets=subnet_selection,
        #     cluster=cluster,
        #     desired_count=1,
        #     enable_execute_command=True,
        #     max_healthy_percent=200,
        #     min_healthy_percent=100,

        # )


        # ecs_security_group_ingress = ec2.CfnSecurityGroupIngress(
        #     self,
        #     'RowAdminApiSGIngress',
        #     ip_protocol='tcp',
        #     from_port=8080,
        #     to_port=8080,
        #     group_id=ecs_security_group.security_group_id,
        #     source_security_group_id=load_balancer_security_group.security_group_id
        # )

        # load_balancer_security_group_egress = ec2.CfnSecurityGroupEgress(
        #     self,
        #     'RowAdminApiLBEgress',
        #     ip_protocol='tcp',
        #     from_port=8080,
        #     to_port=8080,
        #     group_id=load_balancer_security_group.security_group_id,
        #     destination_security_group_id=ecs_security_group.security_group_id
        # )

        # target_group.add_target(
        #     ecs_service.load_balancer_target(
        #         container_name='RowAdminAPIContainer',
        #         container_port=8080
        #     )
        # )
