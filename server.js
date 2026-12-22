const express = require('express');
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { marked } = require('marked');

const app = express();
const PORT = 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

const COURSES_DIR    = path.join(__dirname, 'content', 'courses');
const DOCS_DIR       = path.join(__dirname, 'content', 'docs');
const CONTESTS_DIR   = path.join(__dirname, 'content', 'contests');
const SUBMISSIONS_DIR = path.join(__dirname, 'content', 'submissions');

// Автоматически создаем папки, если их еще нет
fs.mkdirSync(COURSES_DIR, { recursive: true });
fs.mkdirSync(DOCS_DIR, { recursive: true });
fs.mkdirSync(CONTESTS_DIR, { recursive: true });
fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });

// Функция чтения всех .md файлов из папки
function loadMarkdownList(dirPath, includeAll = false) {
    if (!fs.existsSync(dirPath)) return [];
    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.md'));

    return files.map(file => {
        const slug = file.replace(/\.md$/, '');
        const fullPath = path.join(dirPath, file);
        const raw = fs.readFileSync(fullPath, 'utf-8');
        const { data, content } = matter(raw);
        const stat = fs.statSync(fullPath);

        const date = data.date
            ? String(data.date)
            : stat.birthtime.toISOString().slice(0, 10);

        const updated = data.updated
            ? String(data.updated)
            : stat.mtime.toISOString().slice(0, 10);

        return {
            slug,
            title: data.title || slug,
            category: data.category || 'Теория',
            description: data.description || '',
            author: data.author || 'BasisX Open Code Foundation',
            date,
            updated,
            status: data.status || 'published',
            order: data.order || 999,
            html: marked.parse(content)
        };
    })
    .filter(item => includeAll || item.status === 'published')
    .sort((a, b) => a.order - b.order);
}

// Главная страница
app.get('/', (req, res) => {
    const courses  = loadMarkdownList(COURSES_DIR);
    const docs     = loadMarkdownList(DOCS_DIR);
    const contests = loadMarkdownList(CONTESTS_DIR);
    res.render('index', { courses, docs, contests, activeTab: 'home' });
});

// Страница чтения курса
app.get('/course/:slug', (req, res) => {
    const courses = loadMarkdownList(COURSES_DIR);
    const current = courses.find(c => c.slug === req.params.slug);
    if (!current) return res.status(404).send('Курс не найден');
    res.render('course', { courses, current, type: 'course' });
});

// Страница чтения документации (LOOM / L-ASM)
app.get('/docs/:slug', (req, res) => {
    const courses = loadMarkdownList(COURSES_DIR);
    const docs = loadMarkdownList(DOCS_DIR);
    const current = docs.find(d => d.slug === req.params.slug);
    if (!current) return res.status(404).send('Документ не найден');
    res.render('course', { courses, current, type: 'docs' });
});

// Страница чтения конкурса
app.get('/contest/:slug', (req, res) => {
    const contests = loadMarkdownList(CONTESTS_DIR);
    const current = contests.find(c => c.slug === req.params.slug);
    if (!current) return res.status(404).send('Конкурс не найден');
    res.render('course', { courses: contests, current, type: 'contest' });
});

// Заготовка: предложить курс
app.get('/submit', (req, res) => {
    res.send('Заготовка страницы «Предложить курс». Скоро здесь будет форма загрузки Markdown.');
});

app.listen(PORT, () => {
    console.log(`BasisX Open Academy запущена: http://localhost:${PORT}`);
});