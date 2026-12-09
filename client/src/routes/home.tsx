function Home() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center space-y-8">
        <h1 className="text-6xl font-bold text-primary">Фабрика опросников</h1>
        <p className="text-xl text-muted-foreground">
          Создавайте увлекательные викторины из популярных тем
        </p>
        <div className="flex gap-4 justify-center">
          <button className="px-8 py-4 bg-primary text-primary-foreground rounded-2xl font-semibold text-lg hover:opacity-90 transition-opacity">
            Редактор
          </button>
          <button className="px-8 py-4 bg-secondary text-secondary-foreground rounded-2xl font-semibold text-lg hover:opacity-90 transition-opacity">
            Играть
          </button>
        </div>
      </div>
    </div>
  );
}

export default Home;
