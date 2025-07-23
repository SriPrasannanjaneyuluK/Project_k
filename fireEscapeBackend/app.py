from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO
from mqtt_handler import MQTTHandler

app = Flask(__name__)
CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*")

# Initialize MQTT handler
mqtt_handler = MQTTHandler(socketio)
mqtt_handler.start()

@app.route('/sensor', methods=['POST'])
def receive_data():
    data = request.json
    mqtt_handler.sensor_data[data['sensor_name']] = data['status']
    return jsonify(success=True)

@app.route('/sensor_status', methods=['GET'])
def get_status():
    return jsonify(mqtt_handler.get_sensor_data())

if __name__ == "__main__":
    socketio.run(app, host="0.0.0.0", port=5000, debug=True)


    