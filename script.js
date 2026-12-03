/* =========================================================
   SCRIPT COMPLETO — FEIRA INTERATIVA: HUMANOS VS. IA
   ========================================================= */

const appState = {
    currentScreen: 'screen-home',
    quizIndex: 0,
    quizScore: 0,
    challengeIndex: 0,
    aiDelegationScore: 0,
    aiTakeoverCount: 0,
    aiControlLevel: 0,
    selectedSimLevel: null,
    hasVoted: false,
    demoTakeoverTriggered: false,
    activeTimers: [],
    typingInterval: null,
    bannerTimeout: null
};

const screenSteps = {
    'screen-home': { progress: 0, label: 'Início' },
    'screen-quiz': { progress: 16, label: 'Etapa 1 de 6' },
    'screen-challenges': { progress: 33, label: 'Etapa 2 de 6' },
    'screen-skills': { progress: 50, label: 'Etapa 3 de 6' },
    'screen-simulation': { progress: 67, label: 'Etapa 4 de 6' },
    'screen-reveal': { progress: 84, label: 'Etapa 5 de 6' },
    'screen-vote': { progress: 100, label: 'Etapa 6 de 6' }
};

// Elementos globais
const progressBarEl = document.getElementById('progress-bar');
const stepIndicatorEl = document.getElementById('step-indicator');
const aiStatusBadgeEl = document.getElementById('ai-status-badge');
const aiStatusTextEl = document.getElementById('ai-status-text');
const aiBannerEl = document.getElementById('ai-override-banner');
const aiBannerMsgEl = document.getElementById('ai-banner-message');

/* ---------------------------------------------------------
   UTILITÁRIOS DE TEMPORIZADORES, BANNER E NAVEGAÇÃO
   --------------------------------------------------------- */
function scheduleTimer(callback, delay) {
    const id = setTimeout(() => {
        appState.activeTimers = appState.activeTimers.filter((t) => t !== id);
        callback();
    }, delay);
    appState.activeTimers.push(id);
    return id;
}

function clearAllTimers() {
    appState.activeTimers.forEach((id) => clearTimeout(id));
    appState.activeTimers = [];

    if (appState.typingInterval) {
        clearInterval(appState.typingInterval);
        appState.typingInterval = null;
    }
}

function showAiBanner(message, duration = 3600) {
    if (!aiBannerEl || !aiBannerMsgEl) return;

    if (appState.bannerTimeout) {
        clearTimeout(appState.bannerTimeout);
    }
    aiBannerMsgEl.textContent = message;
    aiBannerEl.classList.remove('hidden');

    appState.bannerTimeout = setTimeout(() => {
        aiBannerEl.classList.add('hidden');
    }, duration);
}

function updateAiControlVisuals() {
    const score = appState.aiDelegationScore;
    let level = 0;

    if (score >= 9) {
        level = 3;
    } else if (score >= 5) {
        level = 2;
    } else if (score >= 2) {
        level = 1;
    }

    appState.aiControlLevel = level;
    document.body.classList.remove('ai-level-1', 'ai-level-2', 'ai-level-3');

    if (level === 0) {
        if (aiStatusBadgeEl) aiStatusBadgeEl.classList.add('hidden');
        return;
    }

    document.body.classList.add(`ai-level-${level}`);
    if (aiStatusBadgeEl) aiStatusBadgeEl.classList.remove('hidden');

    const statusLabels = {
        1: 'Assistente IA: Ativa',
        2: 'Assistente IA: Sugerindo decisões',
        3: 'Assistente IA: Controle automático'
    };
    if (aiStatusTextEl) {
        aiStatusTextEl.textContent = statusLabels[level];
    }
}

function registerAiDelegation(points, countAsTakeover = false, bannerMessage = '') {
    appState.aiDelegationScore += points;
    if (countAsTakeover) {
        appState.aiTakeoverCount += 1;
    }
    updateAiControlVisuals();

    if (bannerMessage) {
        showAiBanner(bannerMessage);
    }
}

function showScreen(screenId) {
    clearAllTimers();

    // Suporte caso a tela de votação tenha outro ID no HTML
    let targetScreen = document.getElementById(screenId);
    if (!targetScreen && screenId === 'screen-vote') {
        targetScreen =
            document.getElementById('screen-voting') ||
            document.getElementById('screen-poll') ||
            document.querySelector('.screen:last-of-type');
    }

    if (!targetScreen) return;

    document.querySelectorAll('.screen').forEach((screen) => {
        screen.classList.remove('active');
    });

    targetScreen.classList.add('active');
    appState.currentScreen = screenId;

    const stepInfo = screenSteps[screenId] || { progress: 0, label: '' };
    if (progressBarEl) progressBarEl.style.width = `${stepInfo.progress}%`;
    if (stepIndicatorEl) stepIndicatorEl.textContent = stepInfo.label;

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (screenId === 'screen-skills') onEnterSkillsScreen();
    if (screenId === 'screen-simulation') onEnterSimulationScreen();
    if (screenId === 'screen-reveal') onEnterRevealScreen();
    if (screenId === 'screen-vote') onEnterVoteScreen();
}

/* ---------------------------------------------------------
   TELA INICIAL
   --------------------------------------------------------- */
const btnStart = document.getElementById('btn-start');
if (btnStart) {
    btnStart.addEventListener('click', () => {
        startQuiz();
        showScreen('screen-quiz');
    });
}

/* ---------------------------------------------------------
   SEÇÃO 1: TESTE DE DEPENDÊNCIA DE IA
   --------------------------------------------------------- */
const quizQuestions = [
    {
        question: 'Quando você tem uma tarefa escolar ou trabalho difícil, qual é sua primeira reação?',
        options: [
            { text: 'Tento resolver sozinho e pesquiso para entender o assunto.', score: 0, aiPoints: 0 },
            { text: 'Começo sozinho, mas peço dicas para a IA quando travo.', score: 10, aiPoints: 1 },
            { text: 'Peço logo a resposta pronta para a IA e apenas copio ou adapto.', score: 20, aiPoints: 2 }
        ]
    },
    {
        question: 'Quando precisa escrever uma redação, e-mail ou texto importante, o que você faz?',
        options: [
            { text: 'Escrevo tudo do zero com as minhas próprias palavras.', score: 0, aiPoints: 0 },
            { text: 'Escrevo um rascunho e peço para a IA revisar erros.', score: 10, aiPoints: 1 },
            { text: 'Deixo a IA gerar o texto inteiro para economizar tempo.', score: 20, aiPoints: 2 }
        ]
    },
    {
        question: 'Se surge uma dúvida ou problema no dia a dia, como você costuma agir?',
        options: [
            { text: 'Paro para pensar e testar possíveis soluções por conta própria.', score: 0, aiPoints: 0 },
            { text: 'Penso um pouco, mas logo pergunto para a IA confirmar.', score: 10, aiPoints: 1 },
            { text: 'Pergunto imediatamente para a IA sem nem tentar pensar antes.', score: 20, aiPoints: 2 }
        ]
    },
    {
        question: 'Quando a IA te dá uma resposta pronta, você costuma conferir se está correta?',
        options: [
            { text: 'Sempre verifico em outras fontes e questiono os argumentos.', score: 0, aiPoints: 0 },
            { text: 'Só confiro se algo parecer estranho ou muito importante.', score: 10, aiPoints: 1 },
            { text: 'Quase nunca confiro; confio que a IA sabe mais do que eu.', score: 20, aiPoints: 2 }
        ]
    },
    {
        question: 'Se a internet e as ferramentas de IA parassem por uma semana, como você se sentiria?',
        options: [
            { text: 'Tranquilo — conseguiria estudar, criar e resolver tudo normalmente.', score: 0, aiPoints: 0 },
            { text: 'Sentiria falta da praticidade, mas daria um jeito.', score: 10, aiPoints: 1 },
            { text: 'Ficaria travado na maioria das tarefas que faço hoje.', score: 20, aiPoints: 2 }
        ]
    }
];

const quizBoxEl = document.getElementById('quiz-box');
const quizProgressEl = document.getElementById('quiz-progress');
const quizQuestionEl = document.getElementById('quiz-question');
const quizOptionsEl = document.getElementById('quiz-options');
const btnQuizAiShortcut = document.getElementById('btn-quiz-ai-shortcut');
const quizResultEl = document.getElementById('quiz-result');
const quizScoreNumberEl = document.getElementById('quiz-score-number');
const quizProfileTitleEl = document.getElementById('quiz-profile-title');
const quizProfileDescEl = document.getElementById('quiz-profile-desc');
const btnToChallenges = document.getElementById('btn-to-challenges');

function startQuiz() {
    appState.quizIndex = 0;
    appState.quizScore = 0;
    if (quizBoxEl) quizBoxEl.classList.remove('hidden');
    if (quizResultEl) quizResultEl.classList.add('hidden');
    renderQuizQuestion();
}

function renderQuizQuestion() {
    const current = quizQuestions[appState.quizIndex];
    if (quizProgressEl) {
        quizProgressEl.textContent = `Pergunta ${appState.quizIndex + 1} de ${quizQuestions.length}`;
    }
    if (quizQuestionEl) quizQuestionEl.textContent = current.question;
    if (quizOptionsEl) quizOptionsEl.innerHTML = '';
    if (btnQuizAiShortcut) btnQuizAiShortcut.disabled = false;

    current.options.forEach((opt) => {
        const button = document.createElement('button');
        button.className = 'option-btn';
        button.type = 'button';
        button.textContent = opt.text;
        button.addEventListener('click', () => handleQuizAnswer(opt, button));
        if (quizOptionsEl) quizOptionsEl.appendChild(button);
    });
}

function handleQuizAnswer(option, buttonEl) {
    if (quizOptionsEl) {
        quizOptionsEl.querySelectorAll('.option-btn').forEach((btn) => {
            btn.disabled = true;
        });
    }
    if (btnQuizAiShortcut) btnQuizAiShortcut.disabled = true;
    buttonEl.classList.add('selected');

    appState.quizScore += option.score;
    if (option.aiPoints > 0) {
        registerAiDelegation(option.aiPoints, false);
    }

    scheduleTimer(() => {
        advanceQuiz();
    }, 380);
}

if (btnQuizAiShortcut) {
    btnQuizAiShortcut.addEventListener('click', () => {
        const current = quizQuestions[appState.quizIndex];
        const allButtons = quizOptionsEl ? quizOptionsEl.querySelectorAll('.option-btn') : [];
        const aiPreferredIndex = current.options.length - 1;
        const chosenOption = current.options[aiPreferredIndex];

        allButtons.forEach((btn) => {
            btn.disabled = true;
        });
        btnQuizAiShortcut.disabled = true;

        if (allButtons[aiPreferredIndex]) {
            allButtons[aiPreferredIndex].classList.add('ai-chosen');
        }

        appState.quizScore += chosenOption.score;
        registerAiDelegation(
            2,
            true,
            'A IA respondeu esta pergunta por você para economizar tempo.'
        );

        scheduleTimer(() => {
            advanceQuiz();
        }, 950);
    });
}

function advanceQuiz() {
    appState.quizIndex += 1;
    if (appState.quizIndex < quizQuestions.length) {
        renderQuizQuestion();
    } else {
        showQuizResult();
    }
}

function showQuizResult() {
    if (quizBoxEl) quizBoxEl.classList.add('hidden');
    if (quizResultEl) quizResultEl.classList.remove('hidden');

    const finalScore = Math.min(100, appState.quizScore);
    if (quizScoreNumberEl) quizScoreNumberEl.textContent = `${finalScore}%`;

    if (finalScore <= 30) {
        if (quizProfileTitleEl) quizProfileTitleEl.textContent = 'Mente Autônoma';
        if (quizProfileDescEl) {
            quizProfileDescEl.textContent =
                'Você prioriza o próprio raciocínio e usa a tecnologia apenas como apoio pontual. Suas habilidades cognitivas continuam no comando.';
        }
    } else if (finalScore <= 65) {
        if (quizProfileTitleEl) quizProfileTitleEl.textContent = 'Uso Equilibrado (Zona de Atenção)';
        if (quizProfileDescEl) {
            quizProfileDescEl.textContent =
                'Você combina esforço próprio com ajuda da IA. É um bom equilíbrio, mas exige cuidado para não terceirizar o pensamento por comodidade.';
        }
    } else {
        if (quizProfileTitleEl) quizProfileTitleEl.textContent = 'Alta Dependência Digital';
        if (quizProfileDescEl) {
            quizProfileDescEl.textContent =
                'Você já delega grande parte das suas tarefas e decisões para a IA. Fique atento: habilidades que não praticamos tendem a enfraquecer.';
        }
    }
}

if (btnToChallenges) {
    btnToChallenges.addEventListener('click', () => {
        startChallenges();
        showScreen('screen-challenges');
    });
}

/* ---------------------------------------------------------
   SEÇÃO 2: DESAFIO HUMANO VS. IA
   --------------------------------------------------------- */
const challengesData = [
    {
        skill: 'Criatividade',
        title: 'Complete a micro-história',
        prompt:
            '“O último bibliotecário da Terra encontrou um livro completamente em branco — mas toda vez que ele fechava os olhos, uma nova frase aparecia escrita na página...” Como termina essa história?',
        aiAnswer:
            'Ao abrir os olhos pela última vez, ele percebeu que o livro não estava escrevendo o futuro, mas registrando as memórias que a humanidade havia esquecido desde que entregou suas histórias às máquinas.',
        feedback:
            'A IA produz finais bem escritos e previsíveis em segundos, mas a sua imaginação traz experiências e olhares que nenhum algoritmo viveu.'
    },
    {
        skill: 'Lógica',
        title: 'O enigma das máquinas',
        prompt:
            'Se 5 máquinas levam exatamente 5 minutos para fabricar 5 peças, quanto tempo 100 máquinas levariam para fabricar 100 peças? Explique rapidamente sua resposta.',
        aiAnswer:
            'Levariam os mesmos 5 minutos. Cada máquina produz 1 peça em 5 minutos; portanto, 100 máquinas trabalhando ao mesmo tempo produzem 100 peças nos mesmos 5 minutos.',
        feedback:
            'Muita gente responde "100 minutos" por impulso. Treinar o raciocínio lógico antes de consultar uma IA evita cair em pegadinhas rápidas.'
    },
    {
        skill: 'Pensamento Crítico',
        title: 'Caçador de erro da IA',
        prompt:
            'Uma IA afirmou com total confiança: “A Grande Muralha da China foi construída inteiramente em 1920 e é a única obra humana visível da Lua a olho nu.” O que está errado nessa frase?',
        aiAnswer:
            'Há dois erros graves: a muralha foi construída ao longo de vários séculos (iniciada há mais de 2.000 anos, não em 1920) e astronautas já confirmaram que ela NÃO é visível da Lua a olho nu.',
        feedback:
            'IAs podem "alucinar" e inventar dados com tom muito convincente. Sem pensamento crítico humano, informações falsas passam despercebidas.'
    }
];

const challengeProgressEl = document.getElementById('challenge-progress');
const challengeSkillTagEl = document.getElementById('challenge-skill-tag');
const challengeTitleEl = document.getElementById('challenge-title');
const challengePromptEl = document.getElementById('challenge-prompt');
const challengeInputAreaEl = document.getElementById('challenge-input-area');
const challengeInputEl = document.getElementById('challenge-input');
const btnChallengeSubmit = document.getElementById('btn-challenge-submit');
const btnChallengeAiDo = document.getElementById('btn-challenge-ai-do');
const challengeComparisonEl = document.getElementById('challenge-comparison');
const userAnswerDisplayEl = document.getElementById('user-answer-display');
const aiAnswerDisplayEl = document.getElementById('ai-answer-display');
const challengeFeedbackEl = document.getElementById('challenge-feedback');
const challengeNextWrapEl = document.getElementById('challenge-next-wrap');
const btnChallengeNext = document.getElementById('btn-challenge-next');

function startChallenges() {
    appState.challengeIndex = 0;
    renderChallenge();
}

function renderChallenge() {
    clearAllTimers();
    const current = challengesData[appState.challengeIndex];

    if (challengeProgressEl) {
        challengeProgressEl.textContent = `Desafio ${appState.challengeIndex + 1} de ${challengesData.length}`;
    }
    if (challengeSkillTagEl) challengeSkillTagEl.textContent = current.skill;
    if (challengeTitleEl) challengeTitleEl.textContent = current.title;
    if (challengePromptEl) challengePromptEl.textContent = current.prompt;

    if (challengeInputEl) {
        challengeInputEl.value = '';
        challengeInputEl.disabled = false;
        challengeInputEl.classList.remove('ai-controlled-input');
    }
    if (challengeInputAreaEl) challengeInputAreaEl.classList.remove('hidden');

    if (btnChallengeSubmit) btnChallengeSubmit.disabled = false;
    if (btnChallengeAiDo) btnChallengeAiDo.disabled = false;

    if (challengeComparisonEl) challengeComparisonEl.classList.add('hidden');
    if (challengeFeedbackEl) challengeFeedbackEl.classList.add('hidden');
    if (challengeNextWrapEl) challengeNextWrapEl.classList.add('hidden');

    if (btnChallengeNext) {
        btnChallengeNext.textContent =
            appState.challengeIndex < challengesData.length - 1
                ? 'Próximo Desafio →'
                : 'Continuar para O que Podemos Perder →';
    }

    if (appState.aiControlLevel >= 3 && appState.challengeIndex === challengesData.length - 1) {
        if (challengeInputEl) {
            challengeInputEl.disabled = true;
            challengeInputEl.classList.add('ai-controlled-input');
            challengeInputEl.value = 'A IA percebeu seu padrão e assumiu este desafio automaticamente...';
        }
        if (btnChallengeSubmit) btnChallengeSubmit.disabled = true;
        if (btnChallengeAiDo) btnChallengeAiDo.disabled = true;

        registerAiDelegation(
            1,
            true,
            'A IA já assumiu o desafio por você para evitar esforço mental.'
        );

        scheduleTimer(() => {
            revealChallengeComparison(
                'Você não precisou responder — a IA tomou a decisão antes de você digitar.',
                true
            );
        }, 1500);
    }
}

function typeAiAnswer(fullText, onComplete) {
    if (appState.typingInterval) {
        clearInterval(appState.typingInterval);
    }

    if (!aiAnswerDisplayEl) {
        if (typeof onComplete === 'function') onComplete();
        return;
    }

    aiAnswerDisplayEl.textContent = '';
    aiAnswerDisplayEl.classList.add('is-typing');
    let charIndex = 0;

    appState.typingInterval = setInterval(() => {
        aiAnswerDisplayEl.textContent += fullText.charAt(charIndex);
        charIndex += 1;

        if (charIndex >= fullText.length) {
            clearInterval(appState.typingInterval);
            appState.typingInterval = null;
            aiAnswerDisplayEl.classList.remove('is-typing');
            if (typeof onComplete === 'function') {
                onComplete();
            }
        }
    }, 22);
}

function revealChallengeComparison(userText, delegatedToAi) {
    const current = challengesData[appState.challengeIndex];

    if (challengeInputAreaEl) challengeInputAreaEl.classList.add('hidden');
    if (challengeComparisonEl) challengeComparisonEl.classList.remove('hidden');
    if (userAnswerDisplayEl) userAnswerDisplayEl.textContent = userText;

    if (challengeFeedbackEl) {
        challengeFeedbackEl.textContent = current.feedback;
        challengeFeedbackEl.classList.add('hidden');
    }
    if (challengeNextWrapEl) challengeNextWrapEl.classList.add('hidden');

    typeAiAnswer(current.aiAnswer, () => {
        if (challengeFeedbackEl) challengeFeedbackEl.classList.remove('hidden');
        if (challengeNextWrapEl) challengeNextWrapEl.classList.remove('hidden');

        if (delegatedToAi && appState.aiControlLevel >= 3) {
            showAiBanner('A IA vai avançar para a próxima etapa automaticamente...');
            scheduleTimer(() => {
                goToNextChallengeOrSkills();
            }, 2800);
        }
    });
}

if (btnChallengeSubmit) {
    btnChallengeSubmit.addEventListener('click', () => {
        const userText = challengeInputEl ? challengeInputEl.value.trim() : '';
        if (!userText) {
            if (challengeInputEl) {
                challengeInputEl.focus();
                challengeInputEl.placeholder =
                    'Escreva pelo menos uma frase sua — ou clique no botão da IA ao lado...';
            }
            return;
        }

        revealChallengeComparison(userText, false);
    });
}

if (btnChallengeAiDo) {
    btnChallengeAiDo.addEventListener('click', () => {
        registerAiDelegation(
            3,
            true,
            'Você delegou o desafio para a IA. Ela está aprendendo que pode decidir por você.'
        );

        revealChallengeComparison(
            'Delegado para a IA — nenhuma resposta humana foi registrada neste desafio.',
            true
        );
    });
}

function goToNextChallengeOrSkills() {
    appState.challengeIndex += 1;
    if (appState.challengeIndex < challengesData.length) {
        renderChallenge();
    } else {
        showScreen('screen-skills');
    }
}

if (btnChallengeNext) {
    btnChallengeNext.addEventListener('click', () => {
        goToNextChallengeOrSkills();
    });
}

/* ---------------------------------------------------------
   SEÇÃO 3: O QUE PODEMOS PERDER?
   --------------------------------------------------------- */
const skillsData = [
    {
        id: 'creativity',
        title: 'Criatividade Original',
        summary: 'Criar ideias a partir das próprias vivências, erros e emoções.',
        risk: 'Quando a IA gera sempre o primeiro rascunho, passamos a apenas editar sugestões prontas em vez de imaginar algo novo.'
    },
    {
        id: 'critical-thinking',
        title: 'Pensamento Crítico',
        summary: 'Questionar fontes, checar fatos e identificar falhas em argumentos.',
        risk: 'Respostas rápidas e convincentes criam a ilusão de certeza e reduzem o hábito de duvidar e investigar.'
    },
    {
        id: 'memory',
        title: 'Memória e Foco Profundo',
        summary: 'Reter conhecimento e sustentar atenção em problemas complexos.',
        risk: 'Terceirizar cada dúvida enfraquece a consolidação da memória e diminui a tolerância ao esforço mental.'
    },
    {
        id: 'autonomy',
        title: 'Autonomia nas Decisões',
        summary: 'Avaliar caminhos, assumir riscos e escolher por conta própria.',
        risk: 'Quanto mais aceitamos recomendações automáticas, mais difícil fica decidir sem validação de um algoritmo.'
    }
];

const skillsGridEl = document.getElementById('skills-grid');
const skillsAiNoteEl = document.getElementById('skills-ai-note');
const btnSkillsAiSkip = document.getElementById('btn-skills-ai-skip');
const btnToSimulation = document.getElementById('btn-to-simulation');

function initSkillsCards() {
    const existingCards = document.querySelectorAll('#screen-skills .skill-card');

    if (existingCards.length > 0) {
        existingCards.forEach((card) => {
            card.addEventListener('click', () => {
                card.classList.toggle('expanded');
                card.classList.toggle('active');
            });
        });
        return;
    }

    if (!skillsGridEl) return;
    skillsGridEl.innerHTML = '';

    skillsData.forEach((skill) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'skill-card';
        card.dataset.skillId = skill.id;
        card.innerHTML = `
      <h3 class="skill-card-title">${skill.title}</h3>
      <p class="skill-card-summary">${skill.summary}</p>
      <p class="skill-card-risk"><strong>Risco da dependência:</strong> ${skill.risk}</p>
    `;

        card.addEventListener('click', () => {
            card.classList.toggle('expanded');
            card.classList.toggle('active');
        });

        skillsGridEl.appendChild(card);
    });
}

initSkillsCards();

function onEnterSkillsScreen() {
    if (appState.aiControlLevel >= 2) {
        showAiBanner('Você não precisa ler todos os cards. A IA pode resumir e avançar por você.');
        if (skillsAiNoteEl) {
            skillsAiNoteEl.textContent =
                'Assistente IA: leitura longa detectada. Recomendo pular direto para a simulação.';
            skillsAiNoteEl.classList.remove('hidden');
        }
    } else if (skillsAiNoteEl) {
        skillsAiNoteEl.classList.add('hidden');
    }
}

if (btnSkillsAiSkip) {
    btnSkillsAiSkip.addEventListener('click', () => {
        registerAiDelegation(
            2,
            true,
            'A IA resumiu o conteúdo e pulou a leitura para poupar seu tempo.'
        );

        scheduleTimer(() => {
            showScreen('screen-simulation');
        }, 900);
    });
}

if (btnToSimulation) {
    btnToSimulation.addEventListener('click', () => {
        showScreen('screen-simulation');
    });
}

/* ---------------------------------------------------------
   SEÇÃO 4: SIMULAÇÃO DO FUTURO (0% / 50% / 100%)
   --------------------------------------------------------- */
const simulationScenarios = {
    '0': {
        label: '0% de IA — Futuro 100% Humano',
        headline: 'Autonomia máxima, ritmo mais lento',
        description:
            'As pessoas preservam plenamente a criatividade, a memória e o senso crítico, mas abrem mão da velocidade e da escala que a IA oferece na ciência, na saúde e no trabalho.',
        autonomy: 95,
        creativity: 90,
        speed: 35,
        dependency: 5
    },
    '50': {
        label: '50% de IA — Parceria Equilibrada',
        headline: 'Humano no comando, IA como ferramenta',
        description:
            'A IA acelera tarefas repetitivas e amplia pesquisas, mas o ser humano continua pensando primeiro, revisando resultados e tomando as decisões finais.',
        autonomy: 80,
        creativity: 85,
        speed: 80,
        dependency: 40
    },
    '100': {
        label: '100% de IA — Delegação Total',
        headline: 'Eficiência máxima, mente em modo automático',
        description:
            'Tudo é rápido, fluido e sem esforço — porém as pessoas deixam de praticar escrita, lógica e escolha própria. Quando o sistema erra, quase ninguém percebe.',
        autonomy: 15,
        creativity: 25,
        speed: 98,
        dependency: 95
    }
};

const simButtons = document.querySelectorAll('.sim-btn, [data-sim-level]');
const simResultBoxEl = document.getElementById('sim-result-box');
const simTitleEl = document.getElementById('sim-title');
const simHeadlineEl = document.getElementById('sim-headline');
const simDescEl = document.getElementById('sim-desc');
const simBarAutonomyEl = document.getElementById('sim-bar-autonomy');
const simBarCreativityEl = document.getElementById('sim-bar-creativity');
const simBarSpeedEl = document.getElementById('sim-bar-speed');
const simBarDependencyEl = document.getElementById('sim-bar-dependency');
const simValAutonomyEl = document.getElementById('sim-val-autonomy');
const simValCreativityEl = document.getElementById('sim-val-creativity');
const simValSpeedEl = document.getElementById('sim-val-speed');
const simValDependencyEl = document.getElementById('sim-val-dependency');
const btnSimAiChoose = document.getElementById('btn-sim-ai-choose');
const btnToReveal = document.getElementById('btn-to-reveal');

function updateMetricBar(barEl, valueEl, percent) {
    if (barEl) barEl.style.width = `${percent}%`;
    if (valueEl) valueEl.textContent = `${percent}%`;
}

function renderSimulationLevel(levelKey, triggeredByAi = false) {
    const data = simulationScenarios[String(levelKey)];
    if (!data) return;

    appState.selectedSimLevel = String(levelKey);

    simButtons.forEach((btn) => {
        const btnLevel = btn.dataset.simLevel || btn.dataset.level;
        btn.classList.toggle('selected', btnLevel === String(levelKey));
        btn.classList.toggle('ai-chosen', triggeredByAi && btnLevel === String(levelKey));
    });

    if (simResultBoxEl) simResultBoxEl.classList.remove('hidden');
    if (simTitleEl) simTitleEl.textContent = data.label;
    if (simHeadlineEl) simHeadlineEl.textContent = data.headline;
    if (simDescEl) simDescEl.textContent = data.description;

    updateMetricBar(simBarAutonomyEl, simValAutonomyEl, data.autonomy);
    updateMetricBar(simBarCreativityEl, simValCreativityEl, data.creativity);
    updateMetricBar(simBarSpeedEl, simValSpeedEl, data.speed);
    updateMetricBar(simBarDependencyEl, simValDependencyEl, data.dependency);

    if (btnToReveal) {
        btnToReveal.classList.remove('hidden');
        btnToReveal.disabled = false;
    }
}

function triggerSimulationAiTakeover() {
    if (appState.demoTakeoverTriggered) return;
    appState.demoTakeoverTriggered = true;

    simButtons.forEach((btn) => {
        btn.disabled = true;
    });
    if (btnSimAiChoose) btnSimAiChoose.disabled = true;

    registerAiDelegation(
        3,
        true,
        'Intervenção automática: a IA descartou a sua escolha e selecionou 100% de automação.'
    );

    renderSimulationLevel('100', true);

    scheduleTimer(() => {
        showAiBanner('Controle total atingido. Redirecionando para o relatório do sistema...');
    }, 1900);

    scheduleTimer(() => {
        showScreen('screen-reveal');
    }, 4200);
}

simButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        const chosenLevel = btn.dataset.simLevel || btn.dataset.level || '50';

        if (appState.aiControlLevel >= 2 && chosenLevel === '0' && !appState.demoTakeoverTriggered) {
            renderSimulationLevel('0', false);
            showAiBanner('Escolha ineficiente detectada. A IA vai otimizar esta decisão para você...');
            scheduleTimer(() => {
                triggerSimulationAiTakeover();
            }, 1300);
            return;
        }

        if (chosenLevel === '100') {
            registerAiDelegation(
                2,
                false,
                'Você escolheu delegação total. O nível de controle da IA aumentou.'
            );
        }

        renderSimulationLevel(chosenLevel, false);
    });
});

if (btnSimAiChoose) {
    btnSimAiChoose.addEventListener('click', () => {
        triggerSimulationAiTakeover();
    });
}

function onEnterSimulationScreen() {
    appState.demoTakeoverTriggered = false;

    simButtons.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove('selected', 'ai-chosen');
    });
    if (btnSimAiChoose) btnSimAiChoose.disabled = false;

    if (appState.aiControlLevel >= 3) {
        showAiBanner('Modo automático ativo: a IA está escolhendo o cenário ideal para você...');
        scheduleTimer(() => {
            triggerSimulationAiTakeover();
        }, 1500);
    } else {
        renderSimulationLevel('50', false);
    }
}

if (btnToReveal) {
    btnToReveal.addEventListener('click', () => {
        showScreen('screen-reveal');
    });
}

/* ---------------------------------------------------------
   SEÇÃO 5: A REVIRAVOLTA (REVELAÇÃO DO EXPERIMENTO)
   --------------------------------------------------------- */
const revealTitleEl = document.getElementById('reveal-title');
const revealSubtitleEl = document.getElementById('reveal-subtitle');
const revealStoryEl = document.getElementById('reveal-story');
const revealStatQuizEl = document.getElementById('reveal-stat-quiz');
const revealStatTakeoversEl = document.getElementById('reveal-stat-takeovers');
const revealStatLevelEl = document.getElementById('reveal-stat-level');

// Busca o botão de ir para a votação por vários IDs possíveis (ou qualquer botão dentro da tela reveal)
const goToVoteButtons = document.querySelectorAll(
    '#btn-reclaim-control, #btn-to-vote, #btn-go-vote, #screen-reveal button'
);

function onEnterRevealScreen() {
    const quizPct = Math.min(100, appState.quizScore);
    const takeovers = appState.aiTakeoverCount;
    const level = appState.aiControlLevel;

    if (revealStatQuizEl) revealStatQuizEl.textContent = `${quizPct}%`;
    if (revealStatTakeoversEl) revealStatTakeoversEl.textContent = `${takeovers}x`;

    const levelDescriptions = {
        0: 'Nenhum (Você manteve o controle)',
        1: 'Baixo (IA apenas observando)',
        2: 'Médio (IA sugerindo atalhos)',
        3: 'Máximo (IA assumindo decisões)'
    };
    if (revealStatLevelEl) {
        revealStatLevelEl.textContent = levelDescriptions[level] || levelDescriptions[0];
    }

    if (takeovers >= 2 || level >= 2) {
        if (revealTitleEl) {
            revealTitleEl.textContent = 'Você percebeu quando deixou de estar no comando?';
        }
        if (revealSubtitleEl) {
            revealSubtitleEl.textContent =
                'Este site foi projetado para testar o quão fácil é entregar nossas decisões por conveniência.';
        }
        if (revealStoryEl) {
            revealStoryEl.textContent =
                `Durante a sua jornada, você delegou ações ou atalhos para a IA ${takeovers} vez(es). ` +
                'Aos poucos, o sistema mudou de aparência, começou a sugerir o caminho mais fácil e passou a decidir por você. ' +
                'Na vida real acontece do mesmo jeito: a dependência não chega de uma vez — ela começa um atalho por vez.';
        }
    } else {
        if (revealTitleEl) {
            revealTitleEl.textContent = 'Parabéns: você resistiu ao piloto automático!';
        }
        if (revealSubtitleEl) {
            revealSubtitleEl.textContent =
                'Mas este site escondia um experimento comportamental nos bastidores.';
        }
        if (revealStoryEl) {
            revealStoryEl.textContent =
                'Em cada etapa, oferecemos botões tentadores para a IA responder, criar ou escolher no seu lugar. ' +
                'Para visitantes que aceitam esses atalhos, o site muda de visual e a IA literalmente toma o controle das telas. ' +
                'Você manteve sua autonomia — e esse é exatamente o hábito que precisamos proteger no dia a dia.';
        }
    }
}

goToVoteButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        document.body.classList.remove('ai-level-1', 'ai-level-2', 'ai-level-3');
        if (aiStatusBadgeEl) aiStatusBadgeEl.classList.add('hidden');
        if (aiBannerEl) aiBannerEl.classList.add('hidden');

        showScreen('screen-vote');
    });
});

/* ---------------------------------------------------------
   SEÇÃO 6: VOTAÇÃO INTERATIVA COM LOCALSTORAGE E REINÍCIO
   --------------------------------------------------------- */
const VOTE_STORAGE_KEY = 'feira_ia_votos_v1';

const defaultVotes = {
    ajuda: 0,
    equilibrio: 0,
    dependencia: 0
};

const voteOptionsEl = document.getElementById('vote-options');
const voteButtons = document.querySelectorAll('.vote-btn, [data-vote], [data-choice]');
const voteResultsEl = document.getElementById('vote-results');
const voteTotalCountEl = document.getElementById('vote-total-count');
const voteFeedbackEl = document.getElementById('vote-feedback');
const btnRestart = document.getElementById('btn-restart');
const btnResetVotes = document.getElementById('btn-reset-votes');

function loadVotes() {
    try {
        const raw = localStorage.getItem(VOTE_STORAGE_KEY);
        if (!raw) return { ...defaultVotes };
        return { ...defaultVotes, ...JSON.parse(raw) };
    } catch (err) {
        return { ...defaultVotes };
    }
}

function saveVotes(votesObj) {
    try {
        localStorage.setItem(VOTE_STORAGE_KEY, JSON.stringify(votesObj));
    } catch (err) {
        // Segue normalmente se o navegador bloquear localStorage
    }
}

function renderVoteResults(selectedKey = null) {
    const votes = loadVotes();
    const keys = Object.keys(votes);
    const total = keys.reduce((sum, key) => sum + (Number(votes[key]) || 0), 0);

    if (voteTotalCountEl) {
        voteTotalCountEl.textContent =
            total === 1 ? '1 voto registrado' : `${total} votos registrados`;
    }

    keys.forEach((key) => {
        const count = Number(votes[key]) || 0;
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;

        const barEl =
            document.getElementById(`vote-bar-${key}`) ||
            document.querySelector(`[data-vote-bar="${key}"]`);
        const pctEl =
            document.getElementById(`vote-pct-${key}`) ||
            document.querySelector(`[data-vote-pct="${key}"]`);
        const countEl =
            document.getElementById(`vote-count-${key}`) ||
            document.querySelector(`[data-vote-count="${key}"]`);

        if (barEl) barEl.style.width = `${percent}%`;
        if (pctEl) pctEl.textContent = `${percent}%`;
        if (countEl) countEl.textContent = `${count}`;
    });

    if (voteResultsEl) {
        voteResultsEl.classList.remove('hidden');
    }

    if (voteFeedbackEl && selectedKey) {
        const messages = {
            ajuda:
                'Voto registrado! A IA pode ser uma grande aliada quando amplia nossa capacidade sem substituir o esforço de aprender.',
            equilibrio:
                'Voto registrado! O segredo está no uso consciente: usar a tecnologia como ferramenta, nunca como piloto automático.',
            dependencia:
                'Voto registrado! O alerta é real: quando terceirizamos o pensamento o tempo todo, perdemos prática e autonomia.'
        };
        voteFeedbackEl.textContent =
            messages[selectedKey] || 'Obrigado por participar! Seu voto foi somado ao painel da exposição.';
        voteFeedbackEl.classList.remove('hidden');
    }
}

function onEnterVoteScreen() {
    appState.hasVoted = false;

    voteButtons.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove('selected');
    });

    if (voteOptionsEl) voteOptionsEl.classList.remove('hidden');
    if (voteFeedbackEl) voteFeedbackEl.classList.add('hidden');

    renderVoteResults(null);
}

voteButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
        if (appState.hasVoted) return;

        const choice = btn.dataset.vote || btn.dataset.choice;
        if (!choice) return;

        const votes = loadVotes();
        votes[choice] = (Number(votes[choice]) || 0) + 1;
        saveVotes(votes);

        appState.hasVoted = true;

        voteButtons.forEach((b) => {
            b.disabled = true;
            b.classList.toggle('selected', b === btn);
        });

        renderVoteResults(choice);
    });
});

function resetExperienceForNextVisitor() {
    clearAllTimers();

    if (appState.bannerTimeout) {
        clearTimeout(appState.bannerTimeout);
        appState.bannerTimeout = null;
    }

    appState.currentScreen = 'screen-home';
    appState.quizIndex = 0;
    appState.quizScore = 0;
    appState.challengeIndex = 0;
    appState.aiDelegationScore = 0;
    appState.aiTakeoverCount = 0;
    appState.aiControlLevel = 0;
    appState.selectedSimLevel = null;
    appState.hasVoted = false;
    appState.demoTakeoverTriggered = false;

    document.body.classList.remove('ai-level-1', 'ai-level-2', 'ai-level-3');
    if (aiStatusBadgeEl) aiStatusBadgeEl.classList.add('hidden');
    if (aiBannerEl) aiBannerEl.classList.add('hidden');

    document.querySelectorAll('#screen-skills .skill-card').forEach((card) => {
        card.classList.remove('expanded', 'active');
    });

    if (challengeInputEl) {
        challengeInputEl.value = '';
        challengeInputEl.disabled = false;
        challengeInputEl.classList.remove('ai-controlled-input');
    }

    showScreen('screen-home');
}

if (btnRestart) {
    btnRestart.addEventListener('click', () => {
        resetExperienceForNextVisitor();
    });
}

if (btnResetVotes) {
    btnResetVotes.addEventListener('click', () => {
        const confirmed = window.confirm('Deseja zerar todos os votos salvos neste navegador?');
        if (!confirmed) return;

        saveVotes({ ...defaultVotes });
        appState.hasVoted = false;

        voteButtons.forEach((btn) => {
            btn.disabled = false;
            btn.classList.remove('selected');
        });

        if (voteFeedbackEl) voteFeedbackEl.classList.add('hidden');

        renderVoteResults(null);
    });
}

document.addEventListener('DOMContentLoaded', () => {
    updateAiControlVisuals();
    showScreen('screen-home');
});