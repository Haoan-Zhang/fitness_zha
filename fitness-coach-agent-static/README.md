# Your Intelligent Fitness Coach

这是一个**可直接上传 GitHub 的前端项目文件夹**，不需要安装任何依赖。

你直接双击 `index.html` 就能本地打开，也可以：

- 上传到 GitHub
- 用 Vercel / Netlify 直接部署
- 当作你后续全栈版本的前端原型继续扩展

## 项目特点

这个系统不是普通聊天框，而是把“智能健身教练”建模成一个简化版 **Agentic RL / Sequential Decision** Demo：

- 用户画像输入
- 每日 check-in 输入
- 状态估计：adherence / fatigue / motivation / risk / streak
- 高层动作选择：
  - Assess
  - PlanWorkout
  - ModifyPlan
  - Motivate
  - Educate
  - Recovery
  - EscalateRisk
- 结构化训练计划生成
- reward shaping 展示：
  - adherence
  - performance
  - engagement
  - safety
  - long-term

## 文件结构

```text
fitness-coach-agent-static/
├── index.html
├── styles.css
├── app.js
└── README.md
```

## 怎么运行

### 方法 1：直接打开
直接双击 `index.html`。

### 方法 2：上传 GitHub 后部署
你可以新建一个 GitHub 仓库，然后上传这 4 个文件。

## Vercel 部署

这是一个纯静态项目，部署非常简单：

1. 把整个文件夹上传到 GitHub 仓库
2. 打开 Vercel
3. 选择 Import Project
4. 选择你的 GitHub 仓库
5. 直接 Deploy

因为没有后端依赖，也没有环境变量，所以部署基本不会出错。

## 后续可扩展方向

你后面如果要把它升级成真正的论文 / 项目版本，可以继续加：

1. **后端 API**：把 `app.js` 的策略逻辑迁到 Python / Node 后端
2. **LLM 接口**：接 OpenAI / DeepSeek / Gemini 等模型 API
3. **数据库**：存用户历史轨迹、训练日志、长期 reward
4. **Reward Model**：把手工 reward 换成 learned reward
5. **Offline RL / Simulator**：引入 trajectory dataset 做 policy optimization
6. **可穿戴设备**：接 Apple Health / Fitbit / Garmin 数据

## 安全说明

当前版本只适用于：

- 一般性健身 coaching
- 产品原型展示
- proposal demo

它**不是医疗诊断系统**。
