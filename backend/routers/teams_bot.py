from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Dict, Any
import logging

from backend.database import get_db
from backend.message_parser import HeartMessageParser
from backend.crud import users as crud_users
from backend.crud import heart_records as crud_heart_records
from backend import schemas

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/teams",
    tags=["Teams Bot"],
    responses={404: {"description": "Not found"}},
)

@router.post("/messages")
async def handle_teams_message(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Handle incoming Teams bot messages.
    Processes heart messages and creates heart records automatically.
    """
    try:
        # Get the message data from Teams
        message_data = await request.json()
        
        # Extract message text and sender info
        message_text = message_data.get("text", "").strip()
        sender_info = message_data.get("from", {})
        sender_name = sender_info.get("name", "Unknown")
        
        logger.info(f"Received message from {sender_name}: {message_text}")
        
        # Check if it's a heart message
        if not HeartMessageParser.is_heart_message(message_text):
            logger.info("Not a heart message, ignoring")
            return {"status": "ignored", "reason": "Not a heart message"}
        
        # Parse the heart message
        parsed = HeartMessageParser.parse_message(message_text)
        if not parsed:
            logger.warning(f"Failed to parse heart message: {message_text}")
            return {"status": "error", "reason": "Failed to parse heart message"}
        
        # Get sender user (for now, we'll look up by name - in production this would use Teams user ID)
        sender_user = await crud_users.get_user_by_name(db, name=sender_name)
        if not sender_user:
            logger.warning(f"Sender not found in database: {sender_name}")
            return {"status": "error", "reason": f"Sender {sender_name} not found in database"}
        
        # Process each recipient
        created_hearts = []
        for recipient_username in parsed["recipients"]:
            # Find recipient user
            recipient_user = await crud_users.get_user_by_name(db, name=recipient_username)
            if not recipient_user:
                logger.warning(f"Recipient not found: {recipient_username}")
                continue
            
            # Prevent self-hearts
            if sender_user.id == recipient_user.id:
                logger.warning(f"User {sender_name} tried to give heart to themselves")
                continue
            
            # Create heart record
            heart_data = schemas.HeartRecordCreate(
                giver_id=sender_user.id,
                recipient_id=recipient_user.id,
                reason=parsed["reason"],
                value=parsed["value"]
            )
            
            try:
                heart_record = await crud_heart_records.create_heart_record(db, heart_data)
                created_hearts.append({
                    "id": heart_record.id,
                    "recipient": recipient_username,
                    "reason": parsed["reason"],
                    "value": parsed["value"].value
                })
                logger.info(f"Created heart: {sender_name} -> {recipient_username} ({parsed['value'].value})")
            except Exception as e:
                logger.error(f"Failed to create heart record: {e}")
                continue
        
        if not created_hearts:
            return {"status": "error", "reason": "No heart records were created"}
        
        return {
            "status": "success",
            "message": f"Created {len(created_hearts)} heart record(s)",
            "hearts": created_hearts
        }
        
    except Exception as e:
        logger.error(f"Error processing Teams message: {e}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@router.get("/test")
async def test_endpoint():
    """Test endpoint to verify the Teams bot router is working."""
    return {"status": "Teams bot endpoint is working!", "parser": "Heart message parser ready"}

# Helper endpoint for testing message parsing
@router.post("/test-parse")
async def test_parse_message(message: Dict[str, str]):
    """
    Test endpoint to parse heart messages without creating records.
    Send: {"text": "❤️ @alice Great work!"}
    """
    message_text = message.get("text", "")
    
    if not HeartMessageParser.is_heart_message(message_text):
        return {"status": "not_heart_message", "text": message_text}
    
    parsed = HeartMessageParser.parse_message(message_text)
    return {
        "status": "parsed" if parsed else "parse_failed",
        "input": message_text,
        "parsed": parsed
    } 