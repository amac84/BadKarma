from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum as SQLAlchemyEnum
from sqlalchemy.orm import relationship, declarative_base
from sqlalchemy.sql import func
import enum

Base = declarative_base() # This Base will be used by models in this file
                          # and then imported by database.py

class ValueEnum(enum.Enum):
    OWNERSHIP = "Ownership"
    KAIZEN = "Kaizen"
    SUPPORT = "Support"
    MASTERY = "Mastery"
    # "Above and Beyond" and "Commitment" removed as per user instruction

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    team = Column(String, nullable=True)
    birthday = Column(DateTime, nullable=True)
    role = Column(String, nullable=True) # Consider an Enum or separate Role table for larger apps
    department = Column(String, nullable=True)

    hearts_given = relationship("HeartRecord", foreign_keys="[HeartRecord.giver_id]", back_populates="giver")
    hearts_received = relationship("HeartRecord", foreign_keys="[HeartRecord.recipient_id]", back_populates="recipient")

class HeartRecord(Base):
    __tablename__ = "heart_records"

    id = Column(Integer, primary_key=True, index=True)
    giver_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    recipient_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    reason = Column(String, nullable=True) # Nullable based on "Rejects the message if no reason is given (if reason is mandatory)"
    value = Column(SQLAlchemyEnum(ValueEnum), nullable=False)

    giver = relationship("User", foreign_keys=[giver_id], back_populates="hearts_given")
    recipient = relationship("User", foreign_keys=[recipient_id], back_populates="hearts_received")

# The Value class (separate DB table for values) has been removed.
# Values are now handled by the fixed ValueEnum directly in HeartRecord.

class AuditLog(Base):
    __tablename__ = "audit_logs" # Optional table

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    raw_message = Column(String, nullable=True)
    status = Column(String, nullable=False) # e.g., "parsed", "rejected"
    notes = Column(String, nullable=True)

# Removed commented out DB engine/session code as it's handled in database.py 