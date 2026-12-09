import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpring, animated } from '@react-spring/web';
import { ArrowLeft, CheckCircle, XCircle, Trophy } from 'lucide-react';

function Play() {
  const navigate = useNavigate();
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);

  const quiz = {
    title: 'Выбор ответа',
    questions: [
      { text: 'В каком году связано событие?', options: ['2020', '2021', '2022', '2023'], correct: 1 },
      { text: 'Какое число связано с темой?', options: ['10', '20', '30', '40'], correct: 2 },
      { text: 'Выберите правильный ответ', options: ['A', 'B', 'C', 'D'], correct: 0 },
    ],
  };

  const handleAnswer = (idx: number) => {
    if (idx === quiz.questions[currentQuestion].correct) {
      setScore(score + 1);
    }
    if (currentQuestion < quiz.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      setShowResult(true);
    }
  };

  const fadeIn = useSpring({
    from: { opacity: 0, transform: 'scale(0.9)' },
    to: { opacity: 1, transform: 'scale(1)' },
  });

  if (showResult) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <animated.div style={fadeIn} className="max-w-2xl w-full bg-card p-12 rounded-3xl shadow-gartic-lg border-4 border-black/5 text-center">
          <Trophy className="w-24 h-24 text-secondary mx-auto mb-6" />
          <h1 className="text-5xl font-bold text-primary mb-4">Результат</h1>
          <div className="text-6xl font-bold text-accent mb-6">
            {score} / {quiz.questions.length}
          </div>
          <p className="text-xl mb-8">
            {score === quiz.questions.length ? '🎉 Отлично!' : score >= quiz.questions.length / 2 ? '👍 Хорошо!' : '📚 Попробуйте ещё!'}
          </p>
          <div className="flex gap-4">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 bg-primary text-primary-foreground px-6 py-4 rounded-3xl font-bold shadow-gartic btn-bounce"
            >
              Пройти ещё раз
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex-1 bg-secondary text-secondary-foreground px-6 py-4 rounded-3xl font-bold shadow-gartic btn-bounce"
            >
              На главную
            </button>
          </div>
        </animated.div>
      </div>
    );
  }

  const question = quiz.questions[currentQuestion];

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-primary hover:text-primary/80 font-semibold mb-6 btn-bounce">
          <ArrowLeft className="w-5 h-5" />
          Назад
        </button>

        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-3xl font-bold text-primary">{quiz.title}</h2>
            <div className="text-xl font-bold">
              {currentQuestion + 1} / {quiz.questions.length}
            </div>
          </div>
          <div className="w-full bg-border rounded-full h-4">
            <div
              className="bg-accent h-4 rounded-full transition-all"
              style={{ width: `${((currentQuestion + 1) / quiz.questions.length) * 100}%` }}
            />
          </div>
        </div>

        <animated.div style={fadeIn} className="bg-card p-8 rounded-3xl shadow-gartic-lg border-4 border-black/5 mb-6">
          <p className="text-2xl font-bold mb-8">{question.text}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {question.options.map((option, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswer(idx)}
                className="bg-primary/10 hover:bg-primary hover:text-primary-foreground p-6 rounded-2xl font-bold text-xl transition-all shadow-gartic btn-bounce border-4 border-black/5"
              >
                {option}
              </button>
            ))}
          </div>
        </animated.div>
      </div>
    </div>
  );
}

export default Play;
