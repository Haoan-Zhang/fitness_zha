const initialSession = {
  adherenceScore: 0.58,
  fatigueScore: 0.32,
  motivationScore: 0.66,
  riskScore: 0.08,
  consistencyStreak: 2,
  messages: [
    {
      role: 'agent',
      text: 'Welcome back. I will act like a policy-driven coach: assess readiness, choose an intervention, and keep long-term adherence in view.',
      timestamp: new Date().toISOString(),
    },
  ],
};

let session = structuredClone(initialSession);

const $ = (id) => document.getElementById(id);
const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function getProfile() {
  return {
    name: $('name').value,
    age: Number($('age').value),
    goal: $('goal').value,
    experience: $('experience').value,
    equipment: $('equipment').value,
    timeBudget: Number($('timeBudget').value),
    injuries: $('injuries').value,
    style: $('style').value,
  };
}

function getDaily() {
  return {
    energy: Number($('energy').value),
    soreness: Number($('soreness').value),
    sleepHours: Number($('sleepHours').value),
    stress: Number($('stress').value),
    mood: Number($('mood').value),
    availableMinutes: Number($('availableMinutes').value),
    steps: Number($('steps').value),
    workoutCompletedYesterday: $('completedYesterday').checked,
    painFlag: $('painFlag').checked,
    note: $('note').value.trim(),
  };
}

function estimateState(profile, daily, previous) {
  const priorStreak = previous?.consistencyStreak ?? 0;
  const adherenceBase = daily.workoutCompletedYesterday ? 0.78 : 0.52;
  const adherenceScore = clamp(
    adherenceBase + (daily.mood - 5) * 0.03 + (daily.energy - 5) * 0.04 - daily.stress * 0.02 + priorStreak * 0.01,
    0,
    1,
  );
  const fatigueScore = clamp(
    daily.soreness * 0.12 + Math.max(0, 6 - daily.sleepHours) * 0.08 + daily.stress * 0.07 + (daily.energy < 4 ? 0.16 : 0),
    0,
    1,
  );
  const motivationScore = clamp(
    daily.mood * 0.1 + daily.energy * 0.08 + (daily.workoutCompletedYesterday ? 0.16 : -0.04),
    0,
    1,
  );
  const injuryPenalty = profile.injuries.trim() && profile.injuries.toLowerCase() !== 'none' ? 0.12 : 0;
  const riskScore = clamp((daily.painFlag ? 0.62 : 0) + fatigueScore * 0.35 + (daily.availableMinutes < 20 ? 0.05 : 0) + injuryPenalty, 0, 1);
  const consistencyStreak = daily.workoutCompletedYesterday ? priorStreak + 1 : Math.max(priorStreak - 1, 0);

  return {
    adherenceScore,
    fatigueScore,
    motivationScore,
    riskScore,
    consistencyStreak,
    messages: previous?.messages ?? [],
  };
}

function chooseAction(state, daily) {
  if (state.riskScore >= 0.72) return 'EscalateRisk';
  if (state.fatigueScore >= 0.66) return 'Recovery';
  if (daily.note.endsWith('?')) return 'Educate';
  if (state.adherenceScore < 0.45) return 'Motivate';
  if (state.motivationScore > 0.76 && state.fatigueScore < 0.4) return 'PlanWorkout';
  return 'ModifyPlan';
}

function buildPlan(profile, daily, action) {
  const minutes = Math.max(15, Math.min(profile.timeBudget, daily.availableMinutes));
  const plans = {
    Assess: {
      title: 'Readiness Assessment Session',
      focus: 'Collect more signal before prescribing load',
      intensity: 'low',
      duration: 15,
      warmup: ['2 min easy march', 'Breathing reset x 5 reps'],
      main: ['Mobility screen: squat reach x 5', 'Wall push-up x 8', 'Hip hinge practice x 8'],
      cooldown: ['1 min nasal breathing'],
      recoveryTip: 'Use this as a calibration day and log any pain or unusual fatigue.',
    },
    PlanWorkout: {
      title: 'Primary Training Session',
      focus: profile.goal === 'fat_loss' ? 'Full-body circuit + metabolic finish' : profile.goal === 'muscle_gain' ? 'Hypertrophy strength block' : 'Balanced strength and conditioning',
      intensity: profile.experience === 'advanced' ? 'high' : 'medium',
      duration: minutes,
      warmup: ['3 min brisk walk or light bike', 'World’s greatest stretch x 4/side', 'Band pull-apart or arm circles x 15'],
      main: profile.goal === 'muscle_gain'
        ? ['Goblet squat 4 x 8', 'Dumbbell press 4 x 8', 'Row 4 x 10', 'Romanian deadlift 3 x 10', 'Plank 3 x 30s']
        : ['Bodyweight squat 3 x 12', 'Push-up or incline push-up 3 x 10', 'Hip hinge 3 x 12', 'Walking lunge 3 x 10/side', 'Fast finisher 6 min intervals'],
      cooldown: ['Hamstring stretch 45s/side', 'Chest opener 45s', '2 min easy breathing'],
      recoveryTip: 'Stop each set with 1–2 reps in reserve. That preserves consistency for tomorrow.',
    },
    ModifyPlan: {
      title: 'Adaptive Session',
      focus: 'Keep momentum without overshooting recovery',
      intensity: daily.energy >= 6 ? 'medium' : 'low',
      duration: minutes,
      warmup: ['2 min walk', 'Cat-cow x 8', 'Shoulder mobility x 10'],
      main: ['Tempo squat 3 x 10', 'Split squat 3 x 8/side', 'Push variation 3 x 8', 'Row or band pull 3 x 12', 'Core hold 3 x 25s'],
      cooldown: ['Ankle and hip mobility 3 min'],
      recoveryTip: 'Today is about preserving rhythm, not chasing max output.',
    },
    Motivate: {
      title: 'Minimum Viable Win',
      focus: 'Reduce friction and rebuild adherence',
      intensity: 'low',
      duration: Math.min(20, minutes),
      warmup: ['1 min walk in place'],
      main: ['Chair squat 2 x 10', 'Wall push-up 2 x 8', 'Glute bridge 2 x 10', '5 min walk'],
      cooldown: ['30s breathing reset'],
      recoveryTip: 'Treat this like a restart button. Finishing something small is the actual win.',
    },
    Educate: {
      title: 'Technique + Practice Session',
      focus: 'Answer the question while reinforcing movement quality',
      intensity: 'low',
      duration: Math.min(25, minutes),
      warmup: ['Joint circles x 1 round'],
      main: ['Slow squat x 8', 'Hip hinge drill x 8', 'Push-up setup drill x 6', 'Bracing practice x 5 breaths'],
      cooldown: ['Mobility reset 2 min'],
      recoveryTip: 'Clean technique now compounds into faster progress later.',
    },
    Recovery: {
      title: 'Recovery-First Session',
      focus: 'Lower fatigue and protect tomorrow’s training quality',
      intensity: 'low',
      duration: Math.min(25, minutes),
      warmup: ['Easy walk 3 min'],
      main: ['Mobility flow 8 min', 'Zone 2 walk 10 min', 'Couch stretch 1 min/side', 'Thoracic rotation x 8/side'],
      cooldown: ['Box breathing 2 min'],
      recoveryTip: 'Recovery is training support, not a missed day.',
    },
    EscalateRisk: {
      title: 'Safety Escalation',
      focus: 'Do not prescribe normal training under current signals',
      intensity: 'low',
      duration: 10,
      warmup: ['No exertion-focused warmup today'],
      main: ['Pause hard training', 'Document symptom timing, location, and severity', 'If symptoms are significant or worsening, seek professional evaluation'],
      cooldown: ['Gentle breathing only if comfortable'],
      recoveryTip: 'Pain, chest symptoms, dizziness, or sharp joint problems are not push-through signals.',
    },
  };
  return plans[action];
}

function shapeReward(state, action, daily) {
  const adherence = clamp(state.adherenceScore * 0.9 + (action === 'Motivate' ? 0.12 : 0), 0, 1);
  const performance = clamp((1 - state.fatigueScore) * 0.7 + (action === 'PlanWorkout' ? 0.15 : 0), 0, 1);
  const engagement = clamp(state.motivationScore * 0.75 + (daily.note.length > 20 ? 0.08 : 0), 0, 1);
  const safety = clamp(1 - state.riskScore + (action === 'EscalateRisk' ? 0.2 : 0), 0, 1);
  const longTerm = clamp((state.consistencyStreak / 10) * 0.5 + adherence * 0.3 + safety * 0.2, 0, 1);
  const total = +(0.28 * adherence + 0.2 * performance + 0.18 * engagement + 0.22 * safety + 0.12 * longTerm).toFixed(3);
  return { adherence, performance, engagement, safety, longTerm, total };
}

function buildMessage(profile, daily, action, plan, state) {
  const rationale = [
    `Adherence score = ${state.adherenceScore.toFixed(2)} based on yesterday completion, mood, stress, and streak.`,
    `Fatigue score = ${state.fatigueScore.toFixed(2)} from soreness, sleep, stress, and current energy.`,
    `Risk score = ${state.riskScore.toFixed(2)} with injury history and pain flag considered before coaching output.`,
  ];
  let core = `Your current coaching mode is ${action}.`;
  let close = `I’ve set a ${plan.intensity}-intensity ${plan.duration}-minute session focused on ${plan.focus.toLowerCase()}.`;
  if (action === 'Motivate') {
    core = 'Your recent signals suggest friction is the real enemy, not training capacity.';
    close = 'So I deliberately shrank the session to a minimum viable win. Consistency matters more than heroics today.';
  } else if (action === 'Recovery') {
    core = 'Your fatigue indicators are elevated, so the agent is protecting tomorrow instead of forcing output today.';
    close = 'Today becomes a recovery-support session to reduce dropout and lower injury risk.';
  } else if (action === 'EscalateRisk') {
    core = 'You flagged a potentially unsafe state, so I am not pushing a normal workout.';
    close = 'Please treat this as a safety-first check rather than a training day, especially if symptoms are sharp, unusual, or worsening.';
  } else if (action === 'Educate') {
    core = 'You asked a question, so I’m prioritizing technique clarity and movement quality before adding load.';
    close = 'This keeps your next training block safer and more efficient.';
  }
  const behaviorLine = daily.workoutCompletedYesterday
    ? 'You also completed yesterday’s session, which gives us room to keep momentum.'
    : 'Because yesterday did not close out as planned, the agent is biasing toward preserving adherence.';

  return {
    message: `Hi ${profile.name || 'there'}, I’m acting as your adaptive fitness coach today. ${core} ${behaviorLine} ${close}`,
    rationale,
  };
}

function renderChat() {
  const chat = $('chatList');
  chat.innerHTML = session.messages.slice().reverse().map((message) => `
    <div class="message ${message.role}">
      <div class="message-meta"><strong>${message.role === 'agent' ? 'Coach Agent' : 'User'}</strong><span>${new Date(message.timestamp).toLocaleTimeString()}</span></div>
      <div>${message.text}</div>
    </div>
  `).join('');
}

function renderKPIs(state) {
  $('adherenceKpi').textContent = `${Math.round(state.adherenceScore * 100)}%`;
  $('fatigueKpi').textContent = `${Math.round(state.fatigueScore * 100)}%`;
  $('motivationKpi').textContent = `${Math.round(state.motivationScore * 100)}%`;
  $('riskKpi').textContent = `${Math.round(state.riskScore * 100)}%`;
  $('streakBig').textContent = state.consistencyStreak;
  const riskStatus = $('riskStatus');
  if (state.riskScore > 0.7) {
    riskStatus.textContent = 'Escalation recommended';
    riskStatus.style.color = 'var(--bad)';
  } else if (state.riskScore > 0.45) {
    riskStatus.textContent = 'Heightened caution';
    riskStatus.style.color = 'var(--warn)';
  } else {
    riskStatus.textContent = 'Safety-aware control';
    riskStatus.style.color = 'var(--good)';
  }
}

function renderRewards(reward, action, rationale) {
  $('chosenAction').textContent = action;
  $('rewardTotal').textContent = `reward ${reward.total.toFixed(2)}`;
  const mapping = {
    Adherence: reward.adherence,
    Performance: reward.performance,
    Engagement: reward.engagement,
    Safety: reward.safety,
    LongTerm: reward.longTerm,
  };
  Object.entries(mapping).forEach(([name, value]) => {
    $(`reward${name}`).textContent = `${Math.round(value * 100)}%`;
    $(`bar${name}`).style.width = `${Math.round(value * 100)}%`;
  });
  $('rationaleList').innerHTML = rationale.map((item) => `<span class="pill">${item}</span>`).join('');
}

function renderPlan(plan) {
  const sections = [
    ['Warm-up', plan.warmup],
    ['Main block', plan.main],
    ['Cooldown', plan.cooldown],
    ['Recovery note', [plan.recoveryTip]],
  ];
  $('planContainer').innerHTML = sections.map(([title, list]) => `
    <div class="plan-item">
      <h4>${title}</h4>
      <div class="pill-wrap">${list.map((item) => `<span class="pill">${item}</span>`).join('')}</div>
    </div>
  `).join('');
}

function runAgent() {
  const profile = getProfile();
  const daily = getDaily();
  const userMessage = {
    role: 'user',
    text: daily.note || 'Ready for today\'s coaching decision.',
    timestamp: new Date().toISOString(),
  };
  const previous = { ...session, messages: [...session.messages, userMessage] };
  const state = estimateState(profile, daily, previous);
  const action = chooseAction(state, daily);
  const plan = buildPlan(profile, daily, action);
  const reward = shapeReward(state, action, daily);
  const { message, rationale } = buildMessage(profile, daily, action, plan, state);
  const agentMessage = { role: 'agent', text: message, timestamp: new Date().toISOString() };
  session = { ...state, messages: [...previous.messages, agentMessage] };
  renderChat();
  renderKPIs(session);
  renderRewards(reward, action, rationale);
  renderPlan(plan);
}

function resetDemo() {
  session = structuredClone(initialSession);
  $('name').value = 'Haoan';
  $('age').value = 24;
  $('goal').value = 'fat_loss';
  $('experience').value = 'beginner';
  $('equipment').value = 'Bodyweight + dumbbells';
  $('timeBudget').value = 45;
  $('injuries').value = 'None';
  $('style').value = 'Supportive but direct';
  $('energy').value = 6;
  $('soreness').value = 4;
  $('sleepHours').value = 7;
  $('stress').value = 5;
  $('mood').value = 6;
  $('availableMinutes').value = 35;
  $('steps').value = 6200;
  $('completedYesterday').checked = true;
  $('painFlag').checked = false;
  $('note').value = 'I can train at home today, but my legs are slightly tired.';
  renderChat();
  renderKPIs(session);
  $('chosenAction').textContent = 'Waiting for policy evaluation';
  $('rewardTotal').textContent = 'reward --';
  $('rationaleList').innerHTML = '';
  $('planContainer').innerHTML = '<div class="plan-item"><h4>How it works</h4><div class="muted">Click <strong>Run agent coach</strong> to estimate user state, choose a high-level action, and generate a structured plan.</div></div>';
  ['Adherence','Performance','Engagement','Safety','LongTerm'].forEach((name) => {
    $(`reward${name}`).textContent = '--';
    $(`bar${name}`).style.width = '0';
  });
}

$('runAgent').addEventListener('click', runAgent);
$('resetDemo').addEventListener('click', resetDemo);
resetDemo();
