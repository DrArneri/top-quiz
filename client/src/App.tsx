import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './routes/home';
import Editor from './routes/editor';
import Play from './routes/play';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/editor" element={<Editor />} />
        <Route path="/play" element={<Play />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
