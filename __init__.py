"""
The flask application package.
"""

from flask import Flask
from flask_socketio import SocketIO
from fireEscapeBackend.mqtt_handler import MQTTHandler

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'  # Change this in production
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize MQTT handler
mqtt_handler = MQTTHandler(socketio)

# Start MQTT when app starts
def start_mqtt():
    mqtt_handler.start()

# Stop MQTT when app stops
def stop_mqtt():
    mqtt_handler.stop()

# Register startup and shutdown functions
app.before_serving = start_mqtt
app.teardown_appcontext = lambda exception=None: stop_mqtt()

import views
