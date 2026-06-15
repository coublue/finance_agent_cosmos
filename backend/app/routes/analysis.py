from fastapi import APIRouter

from app.agents import AnalysisOrchestrator
from app.models.analysis import AnalysisRequest, AnalysisResponse


router = APIRouter(prefix="/api", tags=["analysis"])


@router.post("/analysis", response_model=AnalysisResponse)
def analyze(request: AnalysisRequest) -> AnalysisResponse:
    orchestrator = AnalysisOrchestrator()
    return orchestrator.analyze(request.question, use_deepseek=request.use_deepseek)
