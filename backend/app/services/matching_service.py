import math
from typing import Dict, List

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great circle distance between two points 
    on the earth (specified in decimal degrees)
    """
    # convert decimal degrees to radians 
    lon1, lat1, lon2, lat2 = map(math.radians, [lon1, lat1, lon2, lat2])

    # haversine formula 
    dlon = lon2 - lon1 
    dlat = lat2 - lat1 
    a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a)) 
    r = 6371 # Radius of earth in kilometers.
    return c * r

def extract_coordinates(doc: dict) -> tuple[float, float] | None:
    """
    Safely extracts numeric (lat, lng) coordinates from a user or request document.
    """
    coords = doc.get("coordinates") if isinstance(doc, dict) else None
    if not isinstance(coords, dict):
        return None
    lat = coords.get("lat")
    lng = coords.get("lng")
    if lat is None or lng is None:
        return None
    try:
        return float(lat), float(lng)
    except (TypeError, ValueError):
        return None


def is_blood_compatible(patient_group: str, donor_group: str) -> bool:
    """
    Checks if donor blood group is compatible with patient blood group.
    """
    compatibility = {
        'A+': ['A+', 'A-', 'O+', 'O-'],
        'A-': ['A-', 'O-'],
        'B+': ['B+', 'B-', 'O+', 'O-'],
        'B-': ['B-', 'O-'],
        'AB+': ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
        'AB-': ['A-', 'B-', 'O-', 'AB-'],
        'O+': ['O+', 'O-'],
        'O-': ['O-']
    }
    
    if patient_group not in compatibility:
        return False
        
    return donor_group in compatibility[patient_group]
