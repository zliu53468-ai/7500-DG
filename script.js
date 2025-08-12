// ==== UI 元素 ====
const loginContainer = document.querySelector('.login-container');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const loginStatusEl = document.getElementById('login-status');
const appContainer = document.querySelector('.app-container');

const historyEl = document.getElementById('history');
const probBEl = document.getElementById('prob-B');
const probPEl = document.getElementById('prob-P');
const probTEl = document.getElementById('prob-T');
const suggestionEl = document.getElementById('suggestion');

const btnB = document.getElementById('btn-B');
const btnP = document.getElementById('btn-P');
const btnT = document.getElementById('btn-T');
const btnUndo = document.getElementById('btn-undo');
const btnReset = document.getElementById('btn-reset');

const currentCapitalEl = document.getElementById('current-capital');
const currentStakeEl = document.getElementById('current-stake');
const lossStreakEl = document.getElementById('loss-streak');
const setCapital5000Btn = document.getElementById('set-capital-5000');
const setCapital10000Btn = document.getElementById('set-capital-10000');
const setCapital20000Btn = document.getElementById('set-capital-20000');
const setCapital30000Btn = document.getElementById('set-capital-30000');
const setCapital40000Btn = document.getElementById('set-capital-40000');
const setCapital50000Btn = document.getElementById('set-capital-50000');
const btnWin = document.getElementById('btn-win');
const btnLose = document.getElementById('btn-lose');

const canvasBigRoad = document.getElementById('canvas-bigRoad');

// ==== 全域變數 ====
let gameHistory = [];
let aiPredictor;

let initialCapital = 10000;
let currentCapital = initialCapital;
let baseStake;
let lastStake;
let lossStreak = 0;

// ==== AI 訓練資料與門檻 ====
const trainingThreshold = 5000; // 訓練門檻

// 隨機生成 5000 局的牌路數據
function generateRandomHistory(count) {
    const results = ['B', 'P', 'T'];
    const history = [];
    for (let i = 0; i < count; i++) {
        history.push(results[Math.floor(Math.random() * results.length)]);
    }
    return history;
}
const longGameHistory = generateRandomHistory(trainingThreshold);

function generateTrainingData(history, inputSize = 4) {
    const trainingData = [];
    for (let i = 0; i < history.length - inputSize; i++) {
        const inputSlice = history.slice(i, i + inputSize);
        const outputResult = history[i + inputSize];
        const input = inputSlice.map(result => {
            if (result === 'B') return 1;
            if (result === 'P') return 0;
            return 0.5;
        });
        let output;
        if (outputResult === 'B') output = [1, 0, 0];
        else if (outputResult === 'P') output = [0, 1, 0];
        else output = [0, 0, 1];
        trainingData.push({ input, output });
    }
    return trainingData;
}

// ==== 核心邏輯函式 ====
function setInitialCapital(amount) {
    initialCapital = amount;
    currentCapital = initialCapital;
    baseStake = initialCapital * 0.05;
    lastStake = baseStake;
    lossStreak = 0;
    updateUI();
}

function calculateStake() {
    switch(lossStreak) {
        case 0:
            return initialCapital * 0.05;
        case 1:
            return initialCapital * 0.15;
        case 2:
            return initialCapital * 0.30;
        case 3:
            return initialCapital * 0.50;
        default:
            return 0;
    }
}

function predictNextResult() {
    if (!aiPredictor) {
        probBEl.textContent = '—';
        probPEl.textContent = '—';
        probTEl.textContent = '—';
        suggestionEl.innerHTML = `AI 模組載入失敗，請檢查主控台。`;
        currentStakeEl.textContent = '0.00';
        return;
    }

    if (longGameHistory.length < trainingThreshold) {
        probBEl.textContent = '—';
        probPEl.textContent = '—';
        probTEl.textContent = '—';
        suggestionEl.innerHTML = `AI 訓練資料不足 ${trainingThreshold} 局。<br>請累積足夠歷史數據。`;
        currentStakeEl.textContent = '0.00';
        return;
    }

    if (lossStreak >= 4) {
        suggestionEl.innerHTML = `四關皆敗，下注建議：**休息等待**`;
        currentStakeEl.textContent = '0.00';
        return;
    }

    if (gameHistory.length < 4) {
        probBEl.textContent = '—';
        probPEl.textContent = '—';
        probTEl.textContent = '—';
        suggestionEl.innerHTML = '請輸入至少四局紀錄';
        return;
    }

    const lastFour = gameHistory.slice(-4);
    const input = lastFour.flatMap(result => {
        if (result === 'B') return [1];
        if (result === 'P') return [0];
        return [0.5];
    });

    const predictionOutput = aiPredictor.run(input);
    const [probB, probP, probT] = predictionOutput;

    probBEl.textContent = (probB * 100).toFixed(2);
    probPEl.textContent = (probP * 100).toFixed(2);
    probTEl.textContent = (probT * 100).toFixed(2);

    const probB_pct = probB;
    const probP_pct = probP;
    const probT_pct = probT;
    
    const probThreshold = 0.03; // 3% 的門檻

    let suggestedBet = '觀望';
    let highestLabel = '莊家';
    let highestValue = probB_pct;

    if (probP_pct > highestValue) {
        highestValue = probP_pct;
        highestLabel = '閒家';
    }
    if (probT_pct > highestValue) {
        highestValue = probT_pct;
        highestLabel = '和局';
    }
    
    // 判斷莊家和閒家的機率差
    if (probB_pct - probP_pct > probThreshold) {
        suggestedBet = `建議下注：**莊家**`;
    } else if (probP_pct - probB_pct > probThreshold) {
        suggestedBet = `建議下注：**閒家**`;
    } else {
        suggestedBet = `建議下注：**觀望**`;
    }

    lastStake = calculateStake();
    currentStakeEl.textContent = lastStake.toFixed(2);

    suggestionEl.innerHTML = `莊家勝率：${(probB_pct * 100).toFixed(2)}%<br>閒家勝率：${(probP_pct * 100).toFixed(2)}%<br>${suggestedBet}<br>下注金額: ${lastStake.toFixed(2)}`;
}

function handleWin() {
    currentCapital += lastStake;
    lossStreak = 0;
    lastStake = calculateStake();
    updateUI();
}

function handleLose() {
    currentCapital -= lastStake;
    lossStreak++;
    lastStake = calculateStake();
    updateUI();
}

function handleResult(result) {
    gameHistory.push(result);
    updateUI();
}

function handleUndo() {
    if (gameHistory.length > 0) {
        gameHistory.pop();
        updateUI();
    }
}

function handleReset() {
    gameHistory = [];
    lossStreak = 0;
    currentCapital = initialCapital;
    lastStake = initialCapital * 0.05;
    updateUI();
}

function updateUI() {
    historyEl.textContent = gameHistory.length > 0 ? gameHistory.join(' ') : '—';
    currentCapitalEl.textContent = currentCapital.toFixed(2);
    lossStreakEl.textContent = lossStreak;
    predictNextResult();
}

function handleCapitalButtonClick(e) {
    document.querySelectorAll('.button-group .neon-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    e.target.classList.add('active');

    const amount = parseInt(e.target.textContent.replace(/,/g, ''), 10);
    setInitialCapital(amount);
}

function initializeModel() {
    if (typeof brain !== 'undefined') {
        aiPredictor = new brain.NeuralNetwork();
        
        if (longGameHistory.length >= trainingThreshold) {
            const trainingData = generateTrainingData(longGameHistory);
            aiPredictor.train(trainingData);
        } else {
            console.warn('訓練資料不足，AI 模型尚未完成訓練。');
        }
        
        setInitialCapital(initialCapital);
    } else {
        console.error('Brain.js library is not loaded. Please check your HTML script tag.');
        suggestionEl.innerHTML = 'AI 模組載入失敗，請檢查主控台';
    }
}

// ==== 登入邏輯 ====
const validPasswords = ['pass1', 'pass2', 'pass3', 'pass4', 'pass5'];

function checkPassword() {
    const enteredPassword = passwordInput.value;
    if (validPasswords.includes(enteredPassword)) {
        loginContainer.style.display = 'none';
        appContainer.style.display = 'flex';
        initializeModel(); 
    } else {
        loginStatusEl.textContent = '密碼錯誤，請重新輸入';
        loginStatusEl.style.color = '#ff6347';
    }
}

// ==== 事件綁定 (只綁定一次) ====
loginBtn.addEventListener('click', checkPassword);
passwordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        checkPassword();
    }
});

btnB.addEventListener('click', () => handleResult('B'));
btnP.addEventListener('click', () => handleResult('P'));
btnT.addEventListener('click', () => handleResult('T'));
btnUndo.addEventListener('click', handleUndo);
btnReset.addEventListener('click', handleReset);

btnWin.addEventListener('click', handleWin);
btnLose.addEventListener('click', handleLose);

setCapital5000Btn.addEventListener('click', handleCapitalButtonClick);
setCapital10000Btn.addEventListener('click', handleCapitalButtonClick);
setCapital20000Btn.addEventListener('click', handleCapitalButtonClick);
setCapital30000Btn.addEventListener('click', handleCapitalButtonClick);
setCapital40000Btn.addEventListener('click', handleCapitalButtonClick);
setCapital50000Btn.addEventListener('click', handleCapitalButtonClick);