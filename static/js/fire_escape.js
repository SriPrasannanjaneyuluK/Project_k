document.addEventListener('DOMContentLoaded', function() {
    const socket = io();
    const canvas = document.getElementById('floorCanvas');
    const ctx = canvas.getContext('2d');
    const statusMessage = document.getElementById('status-message');
    
    // Store route elements
    const routeElements = new Map();
    const fireElements = new Map();
    const extinguisherElements = new Map();
    
    // Initialize canvas size
    function resizeCanvas() {
        const container = canvas.parentElement;
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
    }
    
    // Create route elements
    function createRouteElements() {
        // Create route arrows
        ['3FR1A1', '3FR1A2', '3FR1A3', '3FR1A4', '3FR1A5', 
         '3FR1A6', '3FR1A7', '3FR1A8', '3FR1A9', '3FR1A10',
         '3FR2A1', '3FR2A2', '3FR2A3', '3FR2A4', '3FR2A5',
         '3FR2A6', '3FR2A7', '3FR2A8', '3FR2A9', '3FR2A10',
         '3FMR1A1', '3FMR1A2'].forEach(id => {
            const element = document.createElement('div');
            element.className = 'route-arrow';
            element.id = id;
            canvas.parentElement.appendChild(element);
            routeElements.set(id, element);
        });
        
        // Create fire animations
        ['FIRE1', 'FIRE2', 'FIRE3', 'FIRE4'].forEach(id => {
            const element = document.createElement('div');
            element.className = 'fire-animation';
            element.id = id;
            canvas.parentElement.appendChild(element);
            fireElements.set(id, element);
        });
        
        // Create fire extinguishers
        ['3FFE1', '3FFE2', '3FFE3'].forEach(id => {
            const element = document.createElement('div');
            element.className = 'fire-extinguisher';
            element.id = id;
            canvas.parentElement.appendChild(element);
            extinguisherElements.set(id, element);
        });
    }
    
    // Handle fire alert
    socket.on('fire_alert', function(data) {
        const { sensor_id, fire_location, route, main_route, staircase_route, fire_extinguishers } = data;
        
        // Update status message
        statusMessage.textContent = `Fire Alert: Sensor ${sensor_id} detected fire! Showing escape route...`;
        statusMessage.className = 'alert alert-danger';
        
        // Activate fire animation
        const fireElement = fireElements.get(fire_location);
        if (fireElement) {
            fireElement.classList.add('active');
            // Zoom to fire location
            zoomToLocation(fireElement);
        }
        
        // Activate route arrows
        [...route, ...main_route, ...staircase_route].forEach(id => {
            const element = routeElements.get(id);
            if (element) {
                element.classList.add('active');
            }
        });
        
        // Activate fire extinguishers
        fire_extinguishers.forEach(id => {
            const element = extinguisherElements.get(id);
            if (element) {
                element.classList.add('blinking');
            }
        });
    });
    
    // Zoom to location
    function zoomToLocation(element) {
        const rect = element.getBoundingClientRect();
        const container = canvas.parentElement;
        
        // Calculate zoom parameters
        const scale = 2;
        const x = rect.left - (container.clientWidth / 2) + (rect.width / 2);
        const y = rect.top - (container.clientHeight / 2) + (rect.height / 2);
        
        // Apply zoom transform
        container.style.transform = `scale(${scale})`;
        container.style.transformOrigin = 'center center';
        container.style.transition = 'transform 1s ease-out';
    }
    
    // Reset visualization
    function resetVisualization() {
        routeElements.forEach(element => element.classList.remove('active'));
        fireElements.forEach(element => element.classList.remove('active'));
        extinguisherElements.forEach(element => element.classList.remove('blinking'));
        
        const container = canvas.parentElement;
        container.style.transform = 'scale(1)';
        
        statusMessage.textContent = 'System Status: Waiting for sensor signals...';
        statusMessage.className = 'alert alert-info';
    }
    
    // Initialize
    resizeCanvas();
    createRouteElements();
    window.addEventListener('resize', resizeCanvas);
    
    // Handle reset button (you can add this to your HTML)
    document.getElementById('reset-button')?.addEventListener('click', resetVisualization);
}); 