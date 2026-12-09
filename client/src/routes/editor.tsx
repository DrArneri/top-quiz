import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSpring, animated } from '@react-spring/web';
import {
  ArrowLeft, RefreshCw, Sparkles, FileText, Image, CheckCircle, XCircle,
  Loader2, AlertCircle, Edit3, Play, RotateCcw, Info, TrendingUp, ExternalLink
} from 'lucide-react';
import { useTopics, useRefreshTopics, useTopic, useGenerateQuizzes, useJob } from '../api/hooks';

function Editor() {
  const navigate = useNavigate();
  const [selectedTab, setSelectedTab] = useState<'wiki' | 'movie' | 'tv'>('wiki');
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [showPopularityPanel, setShowPopularityPanel] = useState(false);

  const { data: topics, isLoading: topicsLoading } = useTopics(selectedTab);
  const { data: topic } = useTopic(selectedTopicId);
  const refreshMutation = useRefreshTopics();
  const generateMutation = useGenerateQuizzes();
  const { data: job } = useJob(currentJobId);

  const handleRefresh = async () => {
    await refreshMutation.mutateAsync();
  };

  const handleGenerate = async (topicId: string) => {
    setSelectedTopicId(topicId);
    const result = await generateMutation.mutateAsync({ topicId });
    setCurrentJobId(result.jobId);
  };

  const fadeIn = useSpring({
    from: { opacity: 0, transform: 'translateY(20px)' },
    to: { opacity: 1, transform: 'translateY(0px)' },
  });

  // Parse popularity breakdown
  const popularityBreakdown = topic?.popularityBreakdownParsed;

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-primary hover:text-primary/80 font-semibold mb-6 btn-bounce"
        >
          <ArrowLeft className="w-5 h-5" />
          Назад
        </button>

        <div className="flex items-center gap-4 mb-6">
          <Sparkles className="w-10 h-10 text-primary" />
          <h1 className="text-5xl font-bold text-primary">Редактор Опросников</h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Topic Discovery */}
        <animated.div style={fadeIn} className="lg:col-span-1 space-y-6">
          {/* Refresh Button */}
          <button
            onClick={handleRefresh}
            disabled={refreshMutation.isPending}
            className="w-full bg-primary text-primary-foreground px-6 py-4 rounded-3xl font-bold text-lg shadow-gartic btn-bounce border-4 border-black/10 flex items-center justify-center gap-3"
          >
            {refreshMutation.isPending ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <RefreshCw className="w-6 h-6" />
            )}
            Получить популярные темы
          </button>

          {/* Tabs */}
          <div className="flex gap-2">
            {(['wiki', 'movie', 'tv'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`flex-1 py-3 px-4 rounded-2xl font-bold transition-all ${
                  selectedTab === tab
                    ? 'bg-secondary text-secondary-foreground shadow-gartic'
                    : 'bg-card hover:bg-card/80'
                }`}
              >
                {tab === 'wiki' && 'Википедия'}
                {tab === 'movie' && 'Фильмы'}
                {tab === 'tv' && 'Сериалы'}
              </button>
            ))}
          </div>

          {/* Topic Cards */}
          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
            {topicsLoading && (
              <div className="text-center py-8">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
              </div>
            )}

            {topics?.map((t: any) => (
              <div
                key={t.id}
                onClick={() => setSelectedTopicId(t.id)}
                className={`bg-card p-4 rounded-3xl shadow-gartic cursor-pointer transition-all hover:scale-[1.02] border-4 ${
                  selectedTopicId === t.id ? 'border-primary' : 'border-black/5'
                }`}
              >
                {t.posterUrl && (
                  <img
                    src={t.posterUrl}
                    alt={t.title}
                    className="w-full h-32 object-cover rounded-2xl mb-3"
                  />
                )}
                <h3 className="font-bold text-lg mb-2">{t.title}</h3>
                <div className="flex items-center gap-2">
                  <div className="bg-accent/20 text-accent px-3 py-1 rounded-full text-sm font-semibold">
                    ⭐ {t.popularityScore}
                  </div>
                  <div className="text-sm text-foreground/60">{t.kind}</div>
                </div>
              </div>
            ))}
          </div>
        </animated.div>

        {/* Right Column: Topic Details & Generation */}
        <div className="lg:col-span-2 space-y-6">
          {!selectedTopicId ? (
            <div className="bg-card p-12 rounded-3xl shadow-gartic-lg border-4 border-black/5 text-center">
              <Sparkles className="w-16 h-16 text-primary/30 mx-auto mb-4" />
              <p className="text-xl text-foreground/50">
                Выберите тему слева для генерации викторин
              </p>
            </div>
          ) : (
            <>
              {/* Topic Header with Popularity */}
              {topic && (
                <div className="bg-card p-6 rounded-3xl shadow-gartic border-4 border-black/5">
                  <h2 className="text-3xl font-bold mb-4">{topic.title}</h2>
                  <div className="flex flex-wrap gap-3">
                    <div className="bg-primary/20 text-primary px-4 py-2 rounded-full font-bold flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Популярность: {topic.popularityScore}
                    </div>
                    {popularityBreakdown && (
                      <button
                        onClick={() => setShowPopularityPanel(!showPopularityPanel)}
                        className="bg-accent/20 text-accent px-4 py-2 rounded-full font-bold flex items-center gap-2 hover:bg-accent/30 transition-colors"
                      >
                        <Info className="w-5 h-5" />
                        Почему тема популярна?
                      </button>
                    )}
                  </div>

                  {/* Popularity Breakdown Panel */}
                  {showPopularityPanel && popularityBreakdown && (
                    <div className="mt-6 p-6 bg-background/50 rounded-2xl space-y-4">
                      <h4 className="font-bold text-lg mb-4">Разбивка популярности:</h4>
                      {popularityBreakdown.items?.map((item: any) => (
                        <div key={item.key} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-bold">{item.label}</span>
                              {item.sourceUrl && (
                                <a
                                  href={item.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                            <div className="font-bold text-lg">
                              {item.contribution}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-foreground/60">
                            <span>Сырое значение: {item.raw}</span>
                            <span>→</span>
                            <span>Нормализовано: {item.normalized}</span>
                            <span>→</span>
                            <span>Вес: {item.weight}</span>
                          </div>
                          <div className="w-full bg-border rounded-full h-3">
                            <div
                              className="bg-accent h-3 rounded-full transition-all"
                              style={{ width: `${item.contribution}%` }}
                            />
                          </div>
                        </div>
                      ))}
                      <div className="mt-4 p-3 bg-primary/10 rounded-xl text-sm">
                        <strong>Формула:</strong> min(100, round(log10(v+1) / log10(max+1) × 100)) × вес
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Generate Button */}
              {!currentJobId && (
                <button
                  onClick={() => handleGenerate(selectedTopicId)}
                  disabled={generateMutation.isPending}
                  className="w-full bg-secondary text-secondary-foreground px-6 py-4 rounded-3xl font-bold text-xl shadow-gartic-lg btn-bounce border-4 border-black/10"
                >
                  {generateMutation.isPending ? 'Запуск...' : '✨ Сгенерировать викторины'}
                </button>
              )}

              {/* Generation Stepper */}
              {job && (
                <div className="bg-card p-6 rounded-3xl shadow-gartic-lg border-4 border-black/5">
                  <h3 className="text-2xl font-bold mb-6">Генерация викторин</h3>
                  <div className="space-y-4">
                    {job.stages?.map((stage: any, idx: number) => (
                      <div
                        key={stage.name}
                        className="flex items-center gap-4 p-4 rounded-2xl bg-background/50 transition-all"
                      >
                        <div className="flex-shrink-0">
                          {stage.status === 'done' && (
                            <CheckCircle className="w-8 h-8 text-success" />
                          )}
                          {stage.status === 'running' && (
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                          )}
                          {stage.status === 'failed' && (
                            <XCircle className="w-8 h-8 text-danger" />
                          )}
                          {stage.status === 'pending' && (
                            <div className="w-8 h-8 rounded-full border-4 border-border" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-bold">
                            {idx + 1}. {stage.name}
                          </div>
                          {stage.error && (
                            <div className="text-sm text-danger mt-1 font-semibold">
                              ❌ {stage.error}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {job.status === 'done' && (
                    <div className="mt-6 p-4 bg-success/20 text-success rounded-2xl font-bold text-center flex items-center justify-center gap-2">
                      <CheckCircle className="w-6 h-6" />
                      Викторины успешно созданы!
                    </div>
                  )}

                  {job.status === 'failed' && (
                    <div className="mt-6 space-y-3">
                      <div className="p-4 bg-danger/20 text-danger rounded-2xl font-bold text-center flex items-center justify-center gap-2">
                        <XCircle className="w-6 h-6" />
                        Ошибка генерации
                      </div>
                      <button
                        className="w-full bg-warning text-white px-6 py-3 rounded-2xl font-bold shadow-gartic btn-bounce flex items-center justify-center gap-2"
                      >
                        <RotateCcw className="w-5 h-5" />
                        Повторить с этого этапа
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Quizzes Section */}
              {job?.status === 'done' && (
                <div className="bg-card p-6 rounded-3xl shadow-gartic-lg border-4 border-black/5">
                  <h3 className="text-2xl font-bold mb-6">Опросники (5)</h3>
                  <div className="space-y-4">
                    {['Выбор ответа', 'Угадай по картинке', 'Правда или ложь', 'Что относится к теме', 'Расставь по порядку'].map((title, idx) => (
                      <div key={idx} className="p-5 bg-background/50 rounded-2xl border-2 border-border hover:border-primary transition-all">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-lg">
                              {idx + 1}
                            </div>
                            <div>
                              <h4 className="font-bold text-lg">{title}</h4>
                              <div className="text-sm text-foreground/60">5 вопросов</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="bg-warning/20 text-warning px-3 py-1 rounded-full text-sm font-bold">
                              Черновик
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button className="flex-1 bg-primary/20 text-primary px-4 py-2 rounded-xl font-bold hover:bg-primary/30 transition-colors flex items-center justify-center gap-2">
                            <Edit3 className="w-4 h-4" />
                            Редактировать
                          </button>
                          <button className="flex-1 bg-accent/20 text-accent px-4 py-2 rounded-xl font-bold hover:bg-accent/30 transition-colors flex items-center justify-center gap-2">
                            <Play className="w-4 h-4" />
                            Пройти
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sources Panel */}
              {topic?.sources && topic.sources.length > 0 && (
                <div className="bg-card p-6 rounded-3xl shadow-gartic border-4 border-black/5">
                  <h3 className="text-2xl font-bold mb-4">Источники и материалы</h3>
                  <div className="space-y-3">
                    {topic.sources.map((source: any) => (
                      <div key={source.id} className="p-4 bg-background/50 rounded-2xl hover:bg-background/70 transition-colors">
                        <div className="flex items-center gap-3 mb-2">
                          {source.type === 'wikipedia' && <FileText className="w-5 h-5 text-accent" />}
                          {source.type === 'tmdb' && <Image className="w-5 h-5 text-primary" />}
                          {source.type === 'pageviews' && <TrendingUp className="w-5 h-5 text-secondary" />}
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-primary hover:underline flex items-center gap-2"
                          >
                            {source.title}
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                        <div className="text-sm text-foreground/60">
                          {source.materials?.length || 0} материалов • {source.type}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Editor;
