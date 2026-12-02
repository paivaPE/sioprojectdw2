const express = require('express');
const { engine } = require('express-handlebars');
const path = require('path');
const sequelize = require('./config/database');

const Usuario = require('./models/Usuario');
const MedidaDisciplinar = require('./models/MedidaDisciplinar');
const Ocorrencia = require('./models/Ocorrencia');
const Turma = require('./models/Turma');
const Aluno = require('./models/Aluno');
const Responsavel = require('./models/Responsavel');
const TipoOcorrencia = require('./models/TipoOcorrencia');

const ocorrenciaRoutes = require('./routes/ocorrenciaRoutes');
const medidaRoutes = require('./routes/medidaRoutes');

Ocorrencia.hasOne(MedidaDisciplinar, { foreignKey: 'ocorrencia_id' });
MedidaDisciplinar.belongsTo(Ocorrencia, { foreignKey: 'ocorrencia_id' });

Turma.hasMany(Aluno, { foreignKey: 'turma_id' });
Aluno.belongsTo(Turma, { foreignKey: 'turma_id' });

TipoOcorrencia.hasMany(Ocorrencia, { foreignKey: 'tipo_ocorrencia_id' });
Ocorrencia.belongsTo(TipoOcorrencia, { foreignKey: 'tipo_ocorrencia_id' });

Aluno.belongsToMany(Responsavel, { through: 'AlunoResponsavel', as: 'responsaveis', foreignKey: 'aluno_id' });
Responsavel.belongsToMany(Aluno, { through: 'AlunoResponsavel', as: 'alunos', foreignKey: 'responsavel_id' });

const app = express();

app.engine('handlebars', engine({
    defaultLayout: 'main',
    layoutsDir: path.join(__dirname, 'views/layouts'),
    runtimeOptions: {
        allowProtoPropertiesByDefault: true,
        allowProtoMethodsByDefault: true
    }
}));
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/ocorrencias', ocorrenciaRoutes);
app.use('/medidas', medidaRoutes);

app.get('/', (req, res) => {
    res.render('entrada');
});

app.get('/dashboard', async (req, res) => {
    try {
        const totalAlunos = await Aluno.count();
        const totalOcorrencias = await Ocorrencia.count();

        res.render('dashboard', { totalAlunos, totalOcorrencias });
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao carregar os contadores da Dashboard.');
    }
});

app.get('/usuarios', async (req, res) => {
    try {
        const usuarios = await Usuario.findAll();
        res.render('usuarios', { usuarios });
    } catch (err) {
        console.error('Erro ao buscar usuários:', err);
        res.status(500).send('Erro ao listar usuários no banco.');
    }
});

app.post('/usuarios/novo', async (req, res) => {
    try {
        const { nome, tipo, matricula } = req.body;
        await Usuario.create({ nome, tipo, matricula });
        res.redirect('/usuarios');
    } catch (err) {
        console.error('Erro ao criar usuário:', err);
        res.status(500).send('Erro ao cadastrar novo usuário.');
    }
});

app.post('/usuarios/deletar/:id', async (req, res) => {
    try {
        await Usuario.destroy({ where: { id: req.params.id } });
        res.redirect('/usuarios');
    } catch (err) {
        console.error('Erro ao deletar usuário:', err);
        res.status(500).send('Erro ao remover usuário.');
    }
});

app.get('/usuarios/editar/:id', async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.params.id);
        res.render('editar-usuario', { usuario });
    } catch (err) {
        console.error('Erro ao buscar usuário para edição:', err);
        res.status(500).send('Erro ao carregar dados do usuário.');
    }
});

app.post('/usuarios/editar/:id', async (req, res) => {
    try {
        const { nome, tipo, matricula } = req.body;
        await Usuario.update(
            { nome, tipo, matricula },
            { where: { id: req.params.id } }
        );
        res.redirect('/usuarios');
    } catch (err) {
        console.error('Erro ao atualizar usuário:', err);
        res.status(500).send('Erro ao salvar alterações do usuário.');
    }
});

app.get('/turmas', async (req, res) => {
    try {
        const turmas = await Turma.findAll({ include: Aluno });
        res.render('turmas', { turmas });
    } catch (err) {
        console.error('Erro ao buscar turmas:', err);
        res.status(500).send('Erro ao listar turmas.');
    }
});

app.post('/turmas/novo', async (req, res) => {
    try {
        const { nome, turno } = req.body;
        await Turma.create({ nome, turno });
        res.redirect('/turmas');
    } catch (err) {
        console.error('Erro ao criar turma:', err);
        res.status(500).send('Erro ao cadastrar turma.');
    }
});

app.get('/turmas/editar/:id', async (req, res) => {
    try {
        const turma = await Turma.findByPk(req.params.id);
        res.render('editar-turma', { turma });
    } catch (err) {
        console.error('Erro ao buscar turma:', err);
        res.status(500).send('Erro ao carregar turma.');
    }
});

app.post('/turmas/editar/:id', async (req, res) => {
    try {
        const { nome, turno } = req.body;
        await Turma.update({ nome, turno }, { where: { id: req.params.id } });
        res.redirect('/turmas');
    } catch (err) {
        console.error('Erro ao atualizar turma:', err);
        res.status(500).send('Erro ao atualizar turma.');
    }
});

app.post('/turmas/deletar/:id', async (req, res) => {
    try {
        await Turma.destroy({ where: { id: req.params.id } });
        res.redirect('/turmas');
    } catch (err) {
        console.error('Erro ao excluir turma:', err);
        res.status(500).send('Erro ao excluir turma.');
    }
});

app.get('/alunos', async (req, res) => {
    try {
        const alunos = await Aluno.findAll({
            include: [
                Turma,
                { model: Responsavel, as: 'responsaveis' }
            ]
        });
        const turmas = await Turma.findAll();
        const responsaveis = await Responsavel.findAll();
        res.render('alunos', { alunos, turmas, responsaveis });
    } catch (err) {
        console.error('Erro ao buscar alunos:', err);
        res.status(500).send('Erro ao listar alunos.');
    }
});

app.post('/alunos/novo', async (req, res) => {
    try {
        const { nome, matricula, turma_id, responsavel_ids } = req.body;
        const aluno = await Aluno.create({
            nome,
            matricula,
            turma_id: turma_id ? Number(turma_id) : null
        });

        if (responsavel_ids) {
            const ids = (Array.isArray(responsavel_ids) ? responsavel_ids : [responsavel_ids])
                .map((id) => Number(id))
                .filter((id) => Number.isInteger(id) && id > 0);
            await aluno.setResponsaveis(ids);
        }

        res.redirect('/alunos');
    } catch (err) {
        console.error('Erro ao criar aluno:', err);
        res.status(500).send('Erro ao cadastrar aluno.');
    }
});

app.get('/alunos/editar/:id', async (req, res) => {
    try {
        const aluno = await Aluno.findByPk(req.params.id, {
            include: [{ model: Responsavel, as: 'responsaveis' }]
        });
        const turmas = await Turma.findAll();
        const responsaveis = await Responsavel.findAll();
        res.render('editar-aluno', { aluno, turmas, responsaveis });
    } catch (err) {
        console.error('Erro ao buscar aluno:', err);
        res.status(500).send('Erro ao carregar aluno.');
    }
});

app.post('/alunos/editar/:id', async (req, res) => {
    try {
        const { nome, matricula, turma_id, responsavel_ids } = req.body;
        const aluno = await Aluno.findByPk(req.params.id);

        if (!aluno) {
            return res.status(404).send('Aluno não encontrado.');
        }

        await aluno.update({
            nome,
            matricula,
            turma_id: turma_id ? Number(turma_id) : null
        });

        const rawIds = responsavel_ids
            ? (Array.isArray(responsavel_ids) ? responsavel_ids : [responsavel_ids])
            : [];

        const ids = rawIds
            .map((id) => Number(id))
            .filter((id) => Number.isInteger(id) && id > 0);

        await aluno.setResponsaveis(ids);

        res.redirect('/alunos');
    } catch (err) {
        console.error('Erro ao atualizar aluno:', err);
        res.status(500).send('Erro ao atualizar aluno.');
    }
});

app.post('/alunos/deletar/:id', async (req, res) => {
    try {
        const aluno = await Aluno.findByPk(req.params.id);

        if (!aluno) {
            return res.status(404).send('Aluno não encontrado.');
        }

        await aluno.setResponsaveis([]);
        await aluno.destroy();

        res.redirect('/alunos');
    } catch (err) {
        console.error('Erro ao excluir aluno:', err);
        res.status(500).send(`Erro ao excluir aluno: ${err.message}`);
    }
});

app.get('/responsaveis', async (req, res) => {
    try {
        const responsaveis = await Responsavel.findAll({
            include: [{ model: Aluno, as: 'alunos' }]
        });
        res.render('responsaveis', { responsaveis });
    } catch (err) {
        console.error('Erro ao buscar responsáveis:', err);
        res.status(500).send('Erro ao listar responsáveis.');
    }
});

app.post('/responsaveis/novo', async (req, res) => {
    try {
        const { nome, telefone } = req.body;
        await Responsavel.create({ nome, telefone });
        res.redirect('/responsaveis');
    } catch (err) {
        console.error('Erro ao criar responsável:', err);
        res.status(500).send('Erro ao cadastrar responsável.');
    }
});

app.get('/responsaveis/editar/:id', async (req, res) => {
    try {
        const responsavel = await Responsavel.findByPk(req.params.id);
        res.render('editar-responsavel', { responsavel });
    } catch (err) {
        console.error('Erro ao buscar responsável:', err);
        res.status(500).send('Erro ao carregar responsável.');
    }
});

app.post('/responsaveis/editar/:id', async (req, res) => {
    try {
        const { nome, telefone } = req.body;
        await Responsavel.update({ nome, telefone }, { where: { id: req.params.id } });
        res.redirect('/responsaveis');
    } catch (err) {
        console.error('Erro ao atualizar responsável:', err);
        res.status(500).send('Erro ao atualizar responsável.');
    }
});

app.post('/responsaveis/deletar/:id', async (req, res) => {
    try {
        await Responsavel.destroy({ where: { id: req.params.id } });
        res.redirect('/responsaveis');
    } catch (err) {
        console.error('Erro ao excluir responsável:', err);
        res.status(500).send('Erro ao excluir responsável.');
    }
});

app.get('/tipos-ocorrencia', async (req, res) => {
    try {
        const tipos = await TipoOcorrencia.findAll();
        res.render('tipos-ocorrencia', { tipos });
    } catch (err) {
        console.error('Erro ao buscar tipos de ocorrência:', err);
        res.status(500).send('Erro ao listar tipos de ocorrência.');
    }
});

app.post('/tipos-ocorrencia/novo', async (req, res) => {
    try {
        const { titulo, gravidade } = req.body;
        await TipoOcorrencia.create({ titulo, gravidade });
        res.redirect('/tipos-ocorrencia');
    } catch (err) {
        console.error('Erro ao criar tipo de ocorrência:', err);
        res.status(500).send('Erro ao cadastrar tipo de ocorrência.');
    }
});

app.get('/tipos-ocorrencia/editar/:id', async (req, res) => {
    try {
        const tipo = await TipoOcorrencia.findByPk(req.params.id);
        res.render('editar-tipo-ocorrencia', { tipo });
    } catch (err) {
        console.error('Erro ao buscar tipo de ocorrência:', err);
        res.status(500).send('Erro ao carregar tipo de ocorrência.');
    }
});

app.post('/tipos-ocorrencia/editar/:id', async (req, res) => {
    try {
        const { titulo, gravidade } = req.body;
        await TipoOcorrencia.update({ titulo, gravidade }, { where: { id: req.params.id } });
        res.redirect('/tipos-ocorrencia');
    } catch (err) {
        console.error('Erro ao atualizar tipo de ocorrência:', err);
        res.status(500).send('Erro ao atualizar tipo de ocorrência.');
    }
});

app.post('/tipos-ocorrencia/deletar/:id', async (req, res) => {
    try {
        await TipoOcorrencia.destroy({ where: { id: req.params.id } });
        res.redirect('/tipos-ocorrencia');
    } catch (err) {
        console.error('Erro ao excluir tipo de ocorrência:', err);
        res.status(500).send('Erro ao excluir tipo de ocorrência.');
    }
});

app.get('/painel-pais', async (req, res) => {
    try {
        const estudantes = await Aluno.findAll();
        res.render('painel_pais', { estudantes, buscou: false });
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao carregar painel dos pais.');
    }
});

app.get('/painel-pais/busca', async (req, res) => {
    try {
        const { aluno_id } = req.query;
        const estudantes = await Aluno.findAll();
        const ocorrencias = await Ocorrencia.findAll({
            where: { aluno_id }
        });

        res.render('painel_pais', {
            estudantes,
            ocorrencias,
            buscou: true
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Erro ao processar busca de ocorrências.');
    }
});

const PORT = process.env.PORT || 3000;

sequelize.sync({ alter: true })
    .then(() => {
        console.log('Banco de dados do SIO sincronizado com sucesso!');
        app.listen(PORT, () => {
            console.log(`SIO rodando em http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Falha no db:', err);
    });