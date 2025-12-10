#!/usr/bin/env python3
"""
StarNet Content Moderation Pipeline
ML-based content analysis with human-in-loop review
"""

import json
import hashlib
import logging
from dataclasses import dataclass, asdict
from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, Any
from abc import ABC, abstractmethod

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


class ContentType(Enum):
    TEXT = "text"
    IMAGE = "image"
    VIDEO = "video"
    AUDIO = "audio"
    FILE = "file"


class ThreatLevel(Enum):
    SAFE = "safe"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class ActionType(Enum):
    APPROVE = "approve"
    QUARANTINE = "quarantine"
    HIDE = "hide"
    DELETE = "delete"
    ESCALATE = "escalate"
    MANUAL_REVIEW = "manual_review"


class ViolationType(Enum):
    NONE = "none"
    SPAM = "spam"
    HARASSMENT = "harassment"
    HATE_SPEECH = "hate_speech"
    VIOLENCE = "violence"
    ADULT_CONTENT = "adult_content"
    MISINFORMATION = "misinformation"
    MALWARE = "malware"
    PHISHING = "phishing"
    COPYRIGHT = "copyright"
    PRIVACY_VIOLATION = "privacy_violation"
    OTHER = "other"


@dataclass
class ContentReport:
    """Report submitted for content review"""
    report_id: str
    content_hash: str
    content_type: ContentType
    reporter_id: str
    reported_user_id: str
    reason: ViolationType
    description: str
    context_metadata: Dict[str, Any]
    created_at: str
    
    def to_dict(self) -> Dict:
        return {
            **asdict(self),
            "content_type": self.content_type.value,
            "reason": self.reason.value,
        }


@dataclass
class ModerationDecision:
    """Decision made by the moderation system"""
    decision_id: str
    report_id: str
    action: ActionType
    threat_level: ThreatLevel
    violations: List[ViolationType]
    confidence: float
    is_automated: bool
    reviewer_id: Optional[str]
    reasoning: str
    reputation_delta: int
    created_at: str
    
    def to_dict(self) -> Dict:
        return {
            **asdict(self),
            "action": self.action.value,
            "threat_level": self.threat_level.value,
            "violations": [v.value for v in self.violations],
        }


class ContentAnalyzer(ABC):
    """Base class for content analyzers"""
    
    @abstractmethod
    def analyze(self, content: bytes, content_type: ContentType) -> Dict[str, Any]:
        pass


class RuleBasedAnalyzer(ContentAnalyzer):
    """Rule-based pre-filter for obvious violations"""
    
    def __init__(self):
        # Blocklist patterns (simplified - use proper NLP in production)
        self.blocklist_patterns = [
            # Add actual patterns in production
        ]
        
    def analyze(self, content: bytes, content_type: ContentType) -> Dict[str, Any]:
        result = {
            "passed": True,
            "violations": [],
            "confidence": 0.0,
        }
        
        if content_type == ContentType.TEXT:
            text = content.decode("utf-8", errors="ignore").lower()
            
            # Check for blocklist patterns
            for pattern in self.blocklist_patterns:
                if pattern in text:
                    result["passed"] = False
                    result["violations"].append(ViolationType.OTHER)
                    result["confidence"] = 0.9
                    break
        
        return result


class MLAnalyzer(ContentAnalyzer):
    """ML-based content classifier"""
    
    def __init__(self, model_endpoint: Optional[str] = None):
        self.model_endpoint = model_endpoint
        self.confidence_threshold = 0.75
        
    def analyze(self, content: bytes, content_type: ContentType) -> Dict[str, Any]:
        """
        Analyze content using ML model
        In production, this would call an ML inference service
        """
        # Placeholder - implement actual ML inference
        result = {
            "labels": [],
            "confidence_scores": {},
            "overall_confidence": 0.0,
            "recommended_action": ActionType.APPROVE,
        }
        
        # Simulate ML classification
        content_hash = hashlib.sha256(content).hexdigest()[:8]
        
        # In production, call actual ML model:
        # response = requests.post(self.model_endpoint, json={
        #     "content": base64.b64encode(content).decode(),
        #     "content_type": content_type.value
        # })
        # result = response.json()
        
        logger.info(f"ML analysis completed for content {content_hash}")
        
        return result


class ModerationPipeline:
    """Main moderation pipeline orchestrator"""
    
    def __init__(
        self,
        rule_analyzer: RuleBasedAnalyzer,
        ml_analyzer: MLAnalyzer,
        auto_action_threshold: float = 0.85,
        manual_review_threshold: float = 0.5,
    ):
        self.rule_analyzer = rule_analyzer
        self.ml_analyzer = ml_analyzer
        self.auto_action_threshold = auto_action_threshold
        self.manual_review_threshold = manual_review_threshold
        self.decision_log: List[ModerationDecision] = []
        
    def process_report(self, report: ContentReport, content: bytes) -> ModerationDecision:
        """Process a content report through the pipeline"""
        logger.info(f"Processing report {report.report_id}")
        
        # Stage 1: Rule-based pre-filter
        rule_result = self.rule_analyzer.analyze(content, report.content_type)
        
        if not rule_result["passed"] and rule_result["confidence"] > self.auto_action_threshold:
            # High-confidence rule violation - auto action
            decision = self._create_decision(
                report=report,
                action=ActionType.QUARANTINE,
                threat_level=ThreatLevel.HIGH,
                violations=rule_result["violations"],
                confidence=rule_result["confidence"],
                is_automated=True,
                reasoning="Rule-based filter detected high-confidence violation",
            )
            self._log_decision(decision)
            return decision
        
        # Stage 2: ML classification
        ml_result = self.ml_analyzer.analyze(content, report.content_type)
        
        # Stage 3: Decision logic
        confidence = ml_result.get("overall_confidence", 0.0)
        violations = self._extract_violations(ml_result)
        threat_level = self._calculate_threat_level(violations, confidence)
        
        if confidence >= self.auto_action_threshold and violations:
            # High-confidence ML detection - auto action
            action = self._determine_action(threat_level)
            decision = self._create_decision(
                report=report,
                action=action,
                threat_level=threat_level,
                violations=violations,
                confidence=confidence,
                is_automated=True,
                reasoning="ML classifier detected high-confidence violation",
            )
        elif confidence >= self.manual_review_threshold:
            # Medium confidence - escalate to human review
            decision = self._create_decision(
                report=report,
                action=ActionType.MANUAL_REVIEW,
                threat_level=threat_level,
                violations=violations,
                confidence=confidence,
                is_automated=True,
                reasoning="Medium confidence - escalated for human review",
            )
        else:
            # Low confidence - approve with monitoring
            decision = self._create_decision(
                report=report,
                action=ActionType.APPROVE,
                threat_level=ThreatLevel.SAFE,
                violations=[],
                confidence=confidence,
                is_automated=True,
                reasoning="Low-confidence classification - approved with monitoring",
            )
        
        self._log_decision(decision)
        return decision
    
    def _create_decision(
        self,
        report: ContentReport,
        action: ActionType,
        threat_level: ThreatLevel,
        violations: List[ViolationType],
        confidence: float,
        is_automated: bool,
        reasoning: str,
        reviewer_id: Optional[str] = None,
    ) -> ModerationDecision:
        """Create a moderation decision"""
        decision_id = hashlib.sha256(
            f"{report.report_id}{datetime.utcnow().isoformat()}".encode()
        ).hexdigest()[:16]
        
        reputation_delta = self._calculate_reputation_delta(action, threat_level)
        
        return ModerationDecision(
            decision_id=decision_id,
            report_id=report.report_id,
            action=action,
            threat_level=threat_level,
            violations=violations,
            confidence=confidence,
            is_automated=is_automated,
            reviewer_id=reviewer_id,
            reasoning=reasoning,
            reputation_delta=reputation_delta,
            created_at=datetime.utcnow().isoformat() + "Z",
        )
    
    def _extract_violations(self, ml_result: Dict) -> List[ViolationType]:
        """Extract violation types from ML result"""
        violations = []
        labels = ml_result.get("labels", [])
        scores = ml_result.get("confidence_scores", {})
        
        label_to_violation = {
            "spam": ViolationType.SPAM,
            "harassment": ViolationType.HARASSMENT,
            "hate": ViolationType.HATE_SPEECH,
            "violence": ViolationType.VIOLENCE,
            "adult": ViolationType.ADULT_CONTENT,
            "misinfo": ViolationType.MISINFORMATION,
        }
        
        for label in labels:
            if label in label_to_violation and scores.get(label, 0) > 0.5:
                violations.append(label_to_violation[label])
        
        return violations
    
    def _calculate_threat_level(
        self, violations: List[ViolationType], confidence: float
    ) -> ThreatLevel:
        """Calculate overall threat level"""
        if not violations:
            return ThreatLevel.SAFE
        
        critical_violations = {
            ViolationType.VIOLENCE,
            ViolationType.MALWARE,
            ViolationType.PHISHING,
        }
        
        high_violations = {
            ViolationType.HATE_SPEECH,
            ViolationType.HARASSMENT,
            ViolationType.ADULT_CONTENT,
        }
        
        if any(v in critical_violations for v in violations) and confidence > 0.8:
            return ThreatLevel.CRITICAL
        elif any(v in high_violations for v in violations) and confidence > 0.7:
            return ThreatLevel.HIGH
        elif confidence > 0.6:
            return ThreatLevel.MEDIUM
        else:
            return ThreatLevel.LOW
    
    def _determine_action(self, threat_level: ThreatLevel) -> ActionType:
        """Determine action based on threat level"""
        action_map = {
            ThreatLevel.CRITICAL: ActionType.DELETE,
            ThreatLevel.HIGH: ActionType.QUARANTINE,
            ThreatLevel.MEDIUM: ActionType.HIDE,
            ThreatLevel.LOW: ActionType.MANUAL_REVIEW,
            ThreatLevel.SAFE: ActionType.APPROVE,
        }
        return action_map.get(threat_level, ActionType.MANUAL_REVIEW)
    
    def _calculate_reputation_delta(
        self, action: ActionType, threat_level: ThreatLevel
    ) -> int:
        """Calculate reputation change for reported user"""
        if action == ActionType.APPROVE:
            return 0
        
        penalty_map = {
            ThreatLevel.CRITICAL: -100,
            ThreatLevel.HIGH: -50,
            ThreatLevel.MEDIUM: -20,
            ThreatLevel.LOW: -5,
            ThreatLevel.SAFE: 0,
        }
        return penalty_map.get(threat_level, 0)
    
    def _log_decision(self, decision: ModerationDecision):
        """Log decision for audit trail"""
        self.decision_log.append(decision)
        logger.info(
            f"Decision {decision.decision_id}: "
            f"action={decision.action.value}, "
            f"threat={decision.threat_level.value}, "
            f"confidence={decision.confidence:.2f}"
        )


class HumanReviewQueue:
    """Queue for human moderation review"""
    
    def __init__(self):
        self.pending_reviews: List[Dict] = []
        self.completed_reviews: List[Dict] = []
        
    def add_for_review(self, report: ContentReport, decision: ModerationDecision):
        """Add item to human review queue"""
        review_item = {
            "report": report.to_dict(),
            "preliminary_decision": decision.to_dict(),
            "added_at": datetime.utcnow().isoformat() + "Z",
            "status": "pending",
            "assigned_to": None,
        }
        self.pending_reviews.append(review_item)
        logger.info(f"Added report {report.report_id} to human review queue")
        
    def assign_reviewer(self, report_id: str, reviewer_id: str):
        """Assign a reviewer to a pending review"""
        for item in self.pending_reviews:
            if item["report"]["report_id"] == report_id:
                item["assigned_to"] = reviewer_id
                item["status"] = "in_review"
                logger.info(f"Assigned {reviewer_id} to review {report_id}")
                return True
        return False
    
    def complete_review(
        self,
        report_id: str,
        reviewer_id: str,
        final_action: ActionType,
        notes: str,
    ) -> Optional[ModerationDecision]:
        """Complete a human review"""
        for i, item in enumerate(self.pending_reviews):
            if item["report"]["report_id"] == report_id:
                # Create final decision
                decision = ModerationDecision(
                    decision_id=hashlib.sha256(
                        f"{report_id}{reviewer_id}{datetime.utcnow().isoformat()}".encode()
                    ).hexdigest()[:16],
                    report_id=report_id,
                    action=final_action,
                    threat_level=ThreatLevel(
                        item["preliminary_decision"]["threat_level"]
                    ),
                    violations=[
                        ViolationType(v)
                        for v in item["preliminary_decision"]["violations"]
                    ],
                    confidence=1.0,  # Human decision = 100% confidence
                    is_automated=False,
                    reviewer_id=reviewer_id,
                    reasoning=notes,
                    reputation_delta=item["preliminary_decision"]["reputation_delta"],
                    created_at=datetime.utcnow().isoformat() + "Z",
                )
                
                # Move to completed
                item["status"] = "completed"
                item["completed_at"] = datetime.utcnow().isoformat() + "Z"
                item["final_decision"] = decision.to_dict()
                self.completed_reviews.append(item)
                self.pending_reviews.pop(i)
                
                logger.info(f"Review completed for {report_id} by {reviewer_id}")
                return decision
        
        return None
    
    def get_pending_count(self) -> int:
        """Get count of pending reviews"""
        return len(self.pending_reviews)
    
    def get_queue_stats(self) -> Dict:
        """Get queue statistics"""
        return {
            "pending": len(self.pending_reviews),
            "completed_today": len([
                r for r in self.completed_reviews
                if r.get("completed_at", "").startswith(
                    datetime.utcnow().strftime("%Y-%m-%d")
                )
            ]),
            "total_completed": len(self.completed_reviews),
        }


def create_pipeline() -> tuple[ModerationPipeline, HumanReviewQueue]:
    """Factory function to create moderation pipeline"""
    rule_analyzer = RuleBasedAnalyzer()
    ml_analyzer = MLAnalyzer()
    
    pipeline = ModerationPipeline(
        rule_analyzer=rule_analyzer,
        ml_analyzer=ml_analyzer,
        auto_action_threshold=0.85,
        manual_review_threshold=0.5,
    )
    
    review_queue = HumanReviewQueue()
    
    return pipeline, review_queue


if __name__ == "__main__":
    # Example usage
    pipeline, review_queue = create_pipeline()
    
    # Create sample report
    report = ContentReport(
        report_id="rpt_001",
        content_hash="abc123",
        content_type=ContentType.TEXT,
        reporter_id="user_001",
        reported_user_id="user_002",
        reason=ViolationType.SPAM,
        description="This looks like spam",
        context_metadata={"channel": "general"},
        created_at=datetime.utcnow().isoformat() + "Z",
    )
    
    # Process report
    content = b"Sample content for moderation"
    decision = pipeline.process_report(report, content)
    
    print(json.dumps(decision.to_dict(), indent=2))
    
    # If manual review needed
    if decision.action == ActionType.MANUAL_REVIEW:
        review_queue.add_for_review(report, decision)
        print(f"Queue stats: {review_queue.get_queue_stats()}")
