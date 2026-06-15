import { useEffect, useState } from "react";
import type { ExampleQuestion } from "../../lib/localData";

interface QuestionConsoleProps {
  examples: Array<ExampleQuestion | string>;
  onAsk: (question: ExampleQuestion | string) => void | Promise<void>;
  isLoading?: boolean;
}

const getQuestionText = (example: ExampleQuestion | string) =>
  typeof example === "string" ? example : example.question;

export function QuestionConsole({ examples, onAsk, isLoading = false }: QuestionConsoleProps) {
  const [question, setQuestion] = useState(examples[0] ? getQuestionText(examples[0]) : "");

  useEffect(() => {
    if (!question && examples[0]) {
      setQuestion(getQuestionText(examples[0]));
    }
  }, [examples, question]);

  const submit = () => {
    const cleanQuestion = question.trim();
    if (cleanQuestion && !isLoading) onAsk(cleanQuestion);
  };

  return (
    <section className="question-console" aria-label="问题控制台">
      <div className="question-input">
        <label htmlFor="question">问题控制台</label>
        <div>
          <input
            id="question"
            value={question}
            disabled={isLoading}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
            placeholder={isLoading ? "正在分析或加载数据..." : "输入一个金融学习问题"}
          />
          <button onClick={submit} type="button" disabled={isLoading || !question.trim()}>
            {isLoading ? "处理中" : "分析"}
          </button>
        </div>
      </div>

      <div className="prompt-row" aria-label="示例问题">
        {examples.length ? (
          examples.map((example) => {
            const text = getQuestionText(example);
            return (
              <button
                key={typeof example === "string" ? example : example.id}
                onClick={() => {
                  setQuestion(text);
                  onAsk(example);
                }}
                type="button"
                disabled={isLoading}
                title={text}
              >
                {text}
              </button>
            );
          })
        ) : (
          <span className="empty-prompts">暂无示例问题，可以直接输入问题开始探索。</span>
        )}
      </div>
    </section>
  );
}
