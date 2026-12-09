import { useSpring, animated, useTrail } from '@react-spring/web';
import { Sparkles, Play, Edit3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function Home() {
  const navigate = useNavigate();

  // Bouncy title animation
  const titleSpring = useSpring({
    from: { opacity: 0, transform: 'scale(0.8) rotate(-5deg)' },
    to: { opacity: 1, transform: 'scale(1) rotate(0deg)' },
    config: { tension: 300, friction: 20 },
  });

  // Staggered button animations
  const buttons = [
    { label: 'Редактор', path: '/editor', icon: Edit3, color: 'primary' },
    { label: 'Играть', path: '/play', icon: Play, color: 'secondary' },
  ];

  const trail = useTrail(buttons.length, {
    from: { opacity: 0, transform: 'translateY(40px) scale(0.9)' },
    to: { opacity: 1, transform: 'translateY(0px) scale(1)' },
    config: { tension: 280, friction: 25 },
  });

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden">
      {/* Animated background decorations */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-32 h-32 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute bottom-20 right-10 w-40 h-40 rounded-full bg-accent/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/3 w-24 h-24 rounded-full bg-secondary/10 blur-2xl" />
      </div>

      <div className="relative z-10 text-center space-y-12 max-w-4xl mx-auto">
        {/* Animated Title */}
        <animated.div style={titleSpring} className="space-y-4">
          <div className="inline-flex items-center gap-3 mb-4">
            <Sparkles className="w-10 h-10 text-primary animate-pulse" />
            <Sparkles className="w-6 h-6 text-accent animate-pulse delay-150" />
            <Sparkles className="w-8 h-8 text-secondary animate-pulse delay-300" />
          </div>

          <h1 className="text-7xl md:text-8xl font-bold bg-gradient-animated bg-clip-text text-transparent mb-4">
            Фабрика
            <br />
            Опросников
          </h1>

          <p className="text-xl md:text-2xl text-foreground/80 font-semibold">
            Создавайте увлекательные викторины
            <br />
            <span className="wavy-underline">из популярных тем!</span>
          </p>
        </animated.div>

        {/* Animated Buttons */}
        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
          {trail.map((style, index) => {
            const button = buttons[index];
            const Icon = button.icon;
            const bgColor = button.color === 'primary'
              ? 'bg-primary hover:bg-primary/90'
              : 'bg-secondary hover:bg-secondary/90';
            const textColor = button.color === 'primary'
              ? 'text-primary-foreground'
              : 'text-secondary-foreground';

            return (
              <animated.button
                key={button.path}
                style={style}
                onClick={() => navigate(button.path)}
                className={`
                  ${bgColor} ${textColor}
                  px-10 py-6 rounded-3xl
                  font-bold text-2xl
                  shadow-gartic-lg
                  btn-bounce
                  flex items-center gap-3
                  min-w-[200px] justify-center
                  border-4 border-black/10
                  transition-all duration-150
                `}
              >
                <Icon className="w-7 h-7" />
                {button.label}
              </animated.button>
            );
          })}
        </div>

        {/* Fun decorative elements */}
        <animated.div
          style={useSpring({
            from: { opacity: 0 },
            to: { opacity: 1 },
            delay: 800,
          })}
          className="flex justify-center gap-4 text-4xl opacity-50"
        >
          <span className="inline-block animate-bounce delay-0">🎨</span>
          <span className="inline-block animate-bounce delay-100">🎯</span>
          <span className="inline-block animate-bounce delay-200">🎮</span>
          <span className="inline-block animate-bounce delay-300">🎪</span>
        </animated.div>
      </div>
    </div>
  );
}

export default Home;

