# Fire Escape Solution

A comprehensive web application for real-time fire safety monitoring and emergency escape route guidance using IoT sensors, MQTT communication, and 3D building visualization.

## 🚨 Features

### Real-time Monitoring
- **IoT Sensor Integration**: Real-time data from fire sensors (3FS1, 3FS2)
- **MQTT Communication**: Bidirectional communication with IoT devices via b37.mqtt.one
- **Live Dashboard**: Real-time status monitoring of building sensors
- **Alert System**: Instant notifications for fire emergencies

### 3D Building Visualization
- **Interactive 3D Model**: Three.js powered building visualization
- **Sensor Location Mapping**: Visual representation of sensor positions
- **Real-time Updates**: Dynamic updates of sensor status in 3D space
- **Escape Route Visualization**: 3D pathfinding for emergency exits

### Emergency Response
- **Smart Escape Routes**: Pre-defined optimal escape routes for each sensor
- **Real-time Guidance**: Step-by-step navigation during emergencies
- **Fire Extinguisher Locations**: Visual markers for fire safety equipment
- **Staircase Routes**: Detailed evacuation paths through staircases

### Web Interface
- **Responsive Design**: Bootstrap 5 powered responsive UI
- **Real-time Updates**: Socket.IO for live data synchronization
- **Mobile Friendly**: Optimized for mobile and tablet devices
- **Multi-page Application**: Separate pages for different functionalities

## 🏗️ Architecture

### Backend (Python Flask)
```
fireEscapeBackend/
├── mqtt_handler.py          # MQTT client for IoT communication
└── app.py                   # Additional backend functionality
```

### Frontend (React + Three.js)
```
fireescapefrontend/
├── src/
│   ├── components/
│   │   ├── ModelScene.js        # Main 3D building scene
│   │   ├── ModelScene2.js       # Alternative 3D scene
│   │   ├── EvacuationRoute.js   # Escape route visualization
│   │   ├── FireEffect.js        # Fire visual effects
│   │   ├── FireSensorHandler.js # Sensor data handling
│   │   ├── CameraController.js  # 3D camera controls
│   │   ├── ArrowHighlighter.js  # Route highlighting
│   │   ├── LocationSymbol.js    # Location markers
│   │   ├── ModelViewer.js       # 3D model viewer
│   │   ├── About.js             # About page component
│   │   └── ContactUs.js         # Contact page component
│   ├── pages/                   # Page components
│   ├── styles/                  # CSS styles
│   ├── utils/                   # Utility functions
│   ├── assets/                  # Static assets
│   ├── config/                  # Configuration files
│   ├── constants/               # Constants
│   ├── images/                  # Image assets
│   ├── App.js                   # Main React application
│   └── index.js                 # Application entry point
├── public/                      # Public assets
├── build/                       # Production build
└── package.json                 # Frontend dependencies
```

### Templates (Flask)
```
templates/
├── index.html              # Home page
├── fire_escape.html        # Main 3D visualization page
├── about.html              # About page
├── contact.html            # Contact page
└── layout.html             # Base template
```

### Static Assets
```
static/
├── content/
│   ├── site.css            # Main site styles
│   ├── bootstrap.css       # Bootstrap CSS
│   └── bootstrap.min.css   # Minified Bootstrap
├── js/
│   └── fire_escape.js      # Main site JavaScript
├── scripts/                # Additional scripts
└── fonts/                  # Font files
```

## 🛠️ Technology Stack

### Backend
- **Flask**: Web framework
- **Flask-SocketIO**: Real-time communication
- **Paho-MQTT**: MQTT client for IoT communication
- **Eventlet**: Asynchronous networking
- **NumPy**: Numerical computations
- **Pillow**: Image processing
- **Requests**: HTTP client
- **Python-dotenv**: Environment variable management

### Frontend
- **React**: UI framework
- **React Three Fiber**: 3D graphics
- **Three.js**: 3D library
- **React Router DOM**: Client-side routing
- **Bootstrap 5**: CSS framework

### Communication
- **MQTT**: IoT device communication (b37.mqtt.one)
- **Socket.IO**: Real-time web communication
- **WebSocket**: Bidirectional communication

## 📦 Installation

### Prerequisites
- Python 3.8+
- Node.js 16+
- npm or yarn

### Backend Setup
```bash
# Install Python dependencies
pip install -r requirements.txt
```

### Frontend Setup
```bash
# Navigate to frontend directory
cd fireescapefrontend

# Install Node.js dependencies
npm install
```

## 🚀 Usage

### Starting the Application
```bash
# Start the Flask development server
python runserver.py
```

The application will be available at: `http://localhost:5555`

### Available Routes
- **Home**: `http://localhost:5555/`
- **Fire Escape Dashboard**: `http://localhost:5555/fire-escape`
- **About**: `http://localhost:5555/about`
- **Contact**: `http://localhost:5555/contact`

### MQTT Configuration
The application connects to MQTT broker for IoT sensor data. Configuration is handled via environment variables:

```bash
# Environment variables (create .env file)
MQTT_BROKER=b37.mqtt.one
MQTT_PORT=1883
MQTT_USER=60flvz9195
MQTT_PASS=defnpqstvw
```

### Supported Sensors
- **3FS1**: Fire sensor 1 with evacuation route
- **3FS2**: Fire sensor 2 with evacuation route
- **Fire Extinguishers**: 3FFE1, 3FFE2, 3FFE3

## 🔧 Development

### Project Structure
```
Project_k/
├── __init__.py                 # Flask app initialization
├── views.py                   # Flask routes
├── runserver.py              # Development server
├── requirements.txt          # Python dependencies
├── package.json             # Root package.json
├── fireEscapeBackend/       # Backend modules
├── templates/               # HTML templates
├── static/                 # Static assets
└── fireescapefrontend/     # Frontend React app
```

### Adding New Sensors
1. Update sensor routes in `fireEscapeBackend/mqtt_handler.py`
2. Add sensor processing logic
3. Update 3D visualization in React components
4. Add UI components for new sensors

### Customizing 3D Building
1. Modify building geometry in `ModelScene.js`
2. Update sensor positions and types
3. Customize materials and textures
4. Add interactive elements

### Extending Escape Routes
1. Update route definitions in `mqtt_handler.py`
2. Modify route visualization in `EvacuationRoute.js`
3. Add new route components
4. Update emergency response protocols

## 🧪 Testing

### Backend Testing
```bash
# Run Python tests
python -m pytest tests/
```

### Frontend Testing
```bash
# Navigate to frontend directory
cd fireescapefrontend

# Run React tests
npm test
```

## 📊 API Documentation

### Socket.IO Events

#### Server to Client
- `fire_alert`: Fire emergency notification with route data
  ```json
  {
    "sensor_id": "3FS1",
    "fire_location": "FIRE1",
    "route": ["3FR1A1", "3FR1A2", ...],
    "main_route": ["3FMR1A1", "3FMR1A2"],
    "staircase_route": ["STR1A1", "STR1A2", ...],
    "fire_extinguishers": ["3FFE1", "3FFE2", "3FFE3"]
  }
  ```

### MQTT Topics

#### Subscribe
- `fire/sensors/#`: Fire sensor data
- `60flvz9195/#`: User-specific sensor data

#### Message Format
```json
{
  "sensor_id": "3FS1",
  "status": "active" | "inactive"
}
```

or

```json
{
  "sensor_name": "3FS1",
  "fire_detected": true | false
}
```

## 🔒 Security

### Authentication
- MQTT authentication with username/password
- Environment variable configuration
- Secure WebSocket connections

### Data Protection
- Input validation and sanitization
- Secure MQTT communication
- Environment variable protection

## 🚀 Deployment

### Production Setup
1. Use production WSGI server (Gunicorn)
2. Configure reverse proxy (Nginx)
3. Set up SSL certificates
4. Configure environment variables
5. Set up monitoring and logging

### Frontend Build
```bash
# Navigate to frontend directory
cd fireescapefrontend

# Build for production
npm run build
```

### Docker Deployment
```dockerfile
# Dockerfile example
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 5555
CMD ["python", "runserver.py"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Contact: [ping me]
- Documentation: [Link to Documentation]

## 🔄 Version History

- **v1.0.0**: Initial release with basic functionality
- **v1.1.0**: Added 3D visualization
- **v1.2.0**: Enhanced escape route algorithms
- **v1.3.0**: Mobile responsive design
- **v2.0.0**: Complete rewrite with React frontend

## 🙏 Acknowledgments

- Three.js community for 3D graphics
- Flask community for web framework
- MQTT community for IoT communication
- Bootstrap team for UI framework

---

**Fire Escape Solution** - Making buildings safer through intelligent monitoring and emergency response systems. 