import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

function Play() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen p-6">
      <button
        onClick={() => navigate('/')}
        className="flex items-center gap-2 text-primary hover:text-primary/80 font-semibold mb-6"
      >
        <ArrowLeft className="w-5 h-5" />
        Назад
      </button>

      <div className="max-w-6xl mx-auto">
        <h1 className="text-5xl font-bold text-secondary mb-8">Играть</h1>
        <div className="bg-card p-8 rounded-3xl shadow-gartic-lg border-4 border-black/5">
          <p className="text-xl text-center text-foreground/70">
            Скоро здесь появится список викторин! 🎮
          </p>
        </div>
      </div>
    </div>
  );
}

export default Play;
