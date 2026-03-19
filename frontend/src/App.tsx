import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ProjectList from './pages/ProjectList'
import ProjectEditor from './pages/ProjectEditor'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProjectList />} />
        <Route path="/project/:id" element={<ProjectEditor />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
