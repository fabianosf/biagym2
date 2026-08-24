import random
import string


def generate_access_code(length=8):
    """Generate a random access code"""
    chars = string.ascii_uppercase + string.digits
    return ''.join(random.choices(chars, k=length))


def format_duration(seconds):
    """Format seconds to human-readable duration"""
    hours = seconds // 3600
    minutes = (seconds % 3600) // 60
    secs = seconds % 60
    
    if hours > 0:
        return f"{hours}h {minutes}m"
    elif minutes > 0:
        return f"{minutes}m {secs}s"
    return f"{secs}s"


def calculate_calories_burned(weight, duration_minutes, intensity='moderate'):
    """
    Estimate calories burned
    
    Intensity levels:
    - light: 3-5 MET
    - moderate: 5-7 MET
    - vigorous: 7-10 MET
    - very_vigorous: 10+ MET
    """
    met_values = {
        'light': 4,
        'moderate': 6,
        'vigorous': 8,
        'very_vigorous': 10
    }
    
    met = met_values.get(intensity, 6)
    calories = met * weight * (duration_minutes / 60)
    
    return round(calories)