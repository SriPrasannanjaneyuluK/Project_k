const SENSOR_LOCATIONS = {
    '3FS1': 'Conference Room',
    '3FS2': 'Workstation 3'
};

const PAGE_EXIT_DISTANCE = {
    'conference': '3',
    'workstation': '9'
};

export function getEvacuationMessage(activeFireSources, pageType) {
    if (!activeFireSources || activeFireSources.size === 0) return null;

    const fireLocations = Array.from(activeFireSources)
        .map(id => SENSOR_LOCATIONS[id] || id);

    const exitDistance = PAGE_EXIT_DISTANCE[pageType] || 'unknown';

    if (pageType === 'conference' || pageType === 'workstation') {
        return {
            title: 'EMERGENCY ALERT',
            fireLocations,
            exitDistance,
            location: fireLocations.join(' and '),
            severity: 'high'
        };
    }

    return {
        title: activeFireSources.size > 1 ? 'Multiple Fire Alerts' : 'Fire Alert',
        fireLocations,
        exitDistance,
        location: fireLocations.join(' and '),
        severity: 'high'
    };
}
