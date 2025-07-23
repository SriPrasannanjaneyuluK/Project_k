import paho.mqtt.client as mqtt
from flask_socketio import SocketIO
import json
import os
from dotenv import load_dotenv

load_dotenv()

class MQTTHandler:
    def __init__(self, socketio: SocketIO):
        self.client = mqtt.Client()
        self.socketio = socketio
        self.sensor_data = {}
        self.sensor_routes = {
            '3FS1': {
                'fire_location': 'FIRE1',
                'route': ['3FR1A1', '3FR1A2', '3FR1A3', '3FR1A4', '3FR1A5', 
                         '3FR1A6', '3FR1A7', '3FR1A8', '3FR1A9', '3FR1A10'],
                'main_route': ['3FMR1A1', '3FMR1A2'],
                'staircase_route': [f'STR1A{i}' for i in range(1, 43)]
            },
            '3FS2': {
                'fire_location': 'FIRE2',
                'route': ['3FR2A1', '3FR2A2', '3FR2A3', '3FR2A4', '3FR2A5',
                         '3FR2A6', '3FR2A7', '3FR2A8', '3FR2A9', '3FR2A10'],
                'main_route': ['3FMR1A1', '3FMR1A2'],
                'staircase_route': [f'STR1A{i}' for i in range(1, 43)]
            }
        }
        self.fire_extinguishers = ['3FFE1', '3FFE2', '3FFE3']
        
        # MQTT setup
        self.client.on_connect = self.on_connect
        self.client.on_message = self.on_message
        
        # Connect to MQTT broker
        mqtt_broker = os.getenv('MQTT_BROKER', 'b37.mqtt.one')
        mqtt_port = int(os.getenv('MQTT_PORT', 1883))
        mqtt_user = os.getenv('MQTT_USER', '60flvz9195')
        mqtt_pass = os.getenv('MQTT_PASS', 'defnpqstvw')
        
        self.client.username_pw_set(mqtt_user, mqtt_pass)
        self.client.connect(mqtt_broker, mqtt_port, 60)
        
    def on_connect(self, client, userdata, flags, rc):
        print(f"Connected to MQTT broker with result code {rc}")
        # Subscribe to both topic formats
        self.client.subscribe("fire/sensors/#")
        self.client.subscribe("60flvz9195/#")
        
    def on_message(self, client, userdata, msg):
        try:
            payload = json.loads(msg.payload.decode())
            print(f"📡 Received message on topic {msg.topic}: {payload}")
            
            # Handle both message formats
            sensor_id = payload.get('sensor_id') or payload.get('sensor_name')
            if not sensor_id:
                print("❌ No sensor identifier found in payload")
                return
                
            # Update sensor data
            if 'status' in payload:
                self.sensor_data[sensor_id] = payload['status']
                print(f"✅ Updated {sensor_id} status to: {payload['status']}")
            elif 'fire_detected' in payload:
                self.sensor_data[sensor_id] = "active" if payload['fire_detected'] else "inactive"
                print(f"✅ Updated {sensor_id} status to: {'active' if payload['fire_detected'] else 'inactive'}")
            
            # Emit socket event if fire is detected
            if sensor_id in self.sensor_routes and self.sensor_data.get(sensor_id) == "active":
                route_data = self.sensor_routes[sensor_id]
                print(f"🚨 Fire alert from {sensor_id} - Emitting route data")
                self.socketio.emit('fire_alert', {
                    'sensor_id': sensor_id,
                    'fire_location': route_data['fire_location'],
                    'route': route_data['route'],
                    'main_route': route_data['main_route'],
                    'staircase_route': route_data['staircase_route'],
                    'fire_extinguishers': self.fire_extinguishers
                })
                
        except json.JSONDecodeError:
            print(f"Invalid JSON payload: {msg.payload}")
        except Exception as e:
            print(f"Error processing message: {str(e)}")
            
    def start(self):
        self.client.loop_start()
        
    def stop(self):
        self.client.loop_stop()
        self.client.disconnect()
        
    def get_sensor_data(self):
        return self.sensor_data