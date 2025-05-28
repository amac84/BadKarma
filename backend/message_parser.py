import re
from typing import List, Optional, Tuple
from backend.models import ValueEnum

class HeartMessageParser:
    """
    Simple parser for heart messages in the format:
    ❤️ @username Great work! #Value
    ❤️ @alice @bob Excellent collaboration! #Mastery
    """
    
    # Regex to match heart messages
    HEART_PATTERN = r'^❤️\s+(@\w+(?:\s+@\w+)*)\s+(.+?)(?:\s+#(\w+))?$'
    
    @classmethod
    def parse_message(cls, message_text: str) -> Optional[dict]:
        """
        Parse a heart message and extract recipients, reason, and value.
        
        Args:
            message_text: The Teams message text
            
        Returns:
            dict with 'recipients', 'reason', 'value' or None if not a heart message
        """
        # Clean up the message
        message_text = message_text.strip()
        
        # Check if it starts with heart emoji
        if not message_text.startswith('❤️'):
            return None
            
        # Extract components using regex
        match = re.match(cls.HEART_PATTERN, message_text)
        if not match:
            return None
            
        mentions_str, reason, value_str = match.groups()
        
        # Extract usernames from mentions
        recipients = re.findall(r'@(\w+)', mentions_str)
        if not recipients:
            return None
            
        # Parse value (default to Ownership if not specified)
        value = cls._parse_value(value_str) if value_str else ValueEnum.OWNERSHIP
        
        return {
            'recipients': recipients,
            'reason': reason.strip(),
            'value': value
        }
    
    @classmethod
    def _parse_value(cls, value_str: str) -> ValueEnum:
        """Parse value string to ValueEnum, case-insensitive."""
        if not value_str:
            return ValueEnum.OWNERSHIP
            
        # Try to match case-insensitively
        for value_enum in ValueEnum:
            if value_enum.value.lower() == value_str.lower():
                return value_enum
                
        # Default to Ownership if no match
        return ValueEnum.OWNERSHIP
    
    @classmethod
    def is_heart_message(cls, message_text: str) -> bool:
        """Quick check if message is a heart message."""
        return message_text.strip().startswith('❤️')

# Example usage and tests
if __name__ == "__main__":
    parser = HeartMessageParser()
    
    # Test cases
    test_messages = [
        "❤️ @alice Great work on the project!",
        "❤️ @bob @charlie Excellent collaboration! #Mastery",
        "❤️ @dave Amazing problem solving #Kaizen",
        "❤️ @eve Outstanding support #Support",
        "Regular message without heart",
        "❤️ @frank", # No reason - should fail
        "❤️ @alice @bob Team effort!", # Default to Ownership
    ]
    
    for msg in test_messages:
        result = parser.parse_message(msg)
        print(f"'{msg}' -> {result}") 