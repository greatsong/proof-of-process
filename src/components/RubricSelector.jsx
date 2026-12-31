import { useEvaluation } from '../context/EvaluationContext'
import './RubricSelector.css'

/** 어떤 기준으로 평가하는지 보여 주고, 여럿이면 고르게 한다. */
function RubricSelector() {
    const { rubrics, currentRubric, selectRubric } = useEvaluation()
    if (!currentRubric) return null

    return (
        <div className="rubric-selector">
            {rubrics.length > 1 ? (
                <div className="rubric-options" role="group" aria-label="평가 기준 고르기">
                    {rubrics.map(rubric => {
                        const selected = currentRubric.id === rubric.id
                        return (
                            <button key={rubric.id} type="button" aria-pressed={selected}
                                className={`rubric-option ${selected ? 'selected' : ''}`} onClick={() => selectRubric(rubric)}>
                                <span className="rubric-option-name">{rubric.name}</span>
                                <span className="rubric-option-meta">{rubric.criteria.length}개 항목</span>
                            </button>
                        )
                    })}
                </div>
            ) : null}
            <details className="rubric-peek">
                <summary>평가 기준: {currentRubric.name}</summary>
                <ul>
                    {currentRubric.criteria.map(c => (
                        <li key={c.id}><strong>{c.name}</strong> ({c.weight}%) {c.description}</li>
                    ))}
                </ul>
            </details>
        </div>
    )
}

export default RubricSelector
