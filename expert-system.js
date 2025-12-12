// Основные классы экспертной системы
class Evidence {
    constructor(id, text) {
        this.id = id;
        this.text = text.trim();
        this.used = false;
        this.answer = null;
        this.timestamp = null;
    }
}

class Hypothesis {
    constructor(name, prior) {
        this.name = name.trim();
        this.prior = prior;
        this.currentProb = prior;
        this.evidences = new Map(); // ev_id -> {py, pn}
        this.explanation = "";
    }
}

class KnowledgeBase {
    constructor() {
        this.description = "";
        this.evidences = [];
        this.hypotheses = [];
        this.loaded = false;
        this.filename = "";
        this.loadTime = null;
    }
}

class ExpertSystem {
    constructor() {
        this.kb = new KnowledgeBase();
        this.consultationActive = false;
        this.answerMode = "KU"; // "KU" или "PROB"
        this.cfMax = 5;
        this.consultationLog = [];
        this.consultationStartTime = null;
        this.currentEvidence = null;
        this.answerHistory = [];
        
        // Статистика
        this.stats = {
            totalQuestions: 0,
            answeredQuestions: 0,
            consultationTime: 0,
            certainty: 0
        };
        
        this.addLog("Экспертная система инициализирована", "system");
    }

    // Загрузка базы знаний
    async loadKnowledgeBase(file) {
        try {
            const text = await file.text();
            const sections = text.split(/\n\s*\n/).filter(s => s.trim());
            
            if (sections.length < 3) {
                throw new Error("Неверный формат базы знаний. Должно быть 3 секции (описание, вопросы, гипотезы).");
            }
            
            // Секция 1: описание
            this.kb.description = sections[0].trim();
            
            // Секция 2: вопросы (свидетельства)
            this.kb.evidences = [];
            const questionLines = sections[1].split('\n');
            
            // Находим строку с "Вопросы:" и начинаем после нее
            let startIndex = 0;
            for (let i = 0; i < questionLines.length; i++) {
                if (questionLines[i].toLowerCase().includes("вопросы")) {
                    startIndex = i + 1;
                    break;
                }
            }
            
            let questionId = 1;
            for (let i = startIndex; i < questionLines.length; i++) {
                let line = questionLines[i].trim();
                if (!line) continue;
                
                // Убираем нумерацию в начале строки
                line = line.replace(/^\d+[\.\)\-\s]+\s*/, '').trim();
                if (line) {
                    this.kb.evidences.push(new Evidence(questionId, line));
                    questionId++;
                }
            }
            
            // Секция 3: гипотезы (блюда)
            this.kb.hypotheses = [];
            const hypothesisLines = sections[2].split('\n');
            
            for (let line of hypothesisLines) {
                line = line.trim();
                if (!line) continue;
                
                const parts = line.split(',').map(p => p.trim());
                if (parts.length < 3) {
                    console.warn("Пропущена строка гипотезы (мало данных):", line);
                    continue;
                }
                
                const name = parts[0];
                const prior = parseFloat(parts[1]);
                
                if (isNaN(prior) || prior < 0 || prior > 1) {
                    console.warn(`Некорректная априорная вероятность для "${name}": ${parts[1]}`);
                    continue;
                }
                
                const hypothesis = new Hypothesis(name, prior);
                
                // Парсинг вероятностей для свидетельств
                for (let i = 2; i + 2 < parts.length; i += 3) {
                    try {
                        const evId = parseInt(parts[i]);
                        const py = parseFloat(parts[i + 1]);
                        const pn = parseFloat(parts[i + 2]);
                        
                        if (isNaN(evId) || isNaN(py) || isNaN(pn)) {
                            console.warn(`Некорректные данные для свидетельства в "${name}"`);
                            continue;
                        }
                        
                        if (py < 0 || py > 1 || pn < 0 || pn > 1) {
                            console.warn(`Вероятности вне диапазона [0,1] в "${name}" для свидетельства ${evId}`);
                            continue;
                        }
                        
                        hypothesis.evidences.set(evId, { py, pn });
                    } catch (e) {
                        console.warn(`Ошибка парсинга свидетельства для "${name}":`, e);
                    }
                }
                
                this.kb.hypotheses.push(hypothesis);
            }
            
            // Проверка целостности
            const validEvidenceIds = new Set(this.kb.evidences.map(ev => ev.id));
            for (const h of this.kb.hypotheses) {
                for (const evId of h.evidences.keys()) {
                    if (!validEvidenceIds.has(evId)) {
                        console.warn(`Гипотеза "${h.name}" ссылается на несуществующее свидетельство ${evId}`);
                    }
                }
            }
            
            this.kb.loaded = true;
            this.kb.filename = file.name;
            this.kb.loadTime = new Date();
            
            this.stats.totalQuestions = this.kb.evidences.length;
            
            this.addLog(`База знаний успешно загружена: "${file.name}"`, "success");
            this.addLog(`Вопросов: ${this.kb.evidences.length}, Блюд: ${this.kb.hypotheses.length}`, "info");
            
            return true;
            
        } catch (error) {
            this.addLog(`Ошибка загрузки базы знаний: ${error.message}`, "error");
            console.error("Ошибка загрузки БЗ:", error);
            return false;
        }
    }

    // Расчет информационной ценности свидетельства
    calculateEvidenceCost(evId) {
        let cost = 0;
        
        for (const h of this.kb.hypotheses) {
            if (!h.evidences.has(evId)) continue;
            
            const { py, pn } = h.evidences.get(evId);
            const p_h = h.currentProb;
            
            // Полная вероятность свидетельства
            const p_e = py * p_h + pn * (1 - p_h);
            
            if (p_e > 0 && p_e < 1) {
                // P(H|E) и P(H|¬E) по теореме Байеса
                const p_h_e = (py * p_h) / p_e;
                const p_h_not_e = ((1 - py) * p_h) / (1 - p_e);
                
                // Ожидаемое изменение уверенности
                cost += p_h * Math.abs(p_h_e - p_h_not_e);
            }
        }
        
        return cost;
    }

    // Получение следующего наиболее информативного вопроса
    getNextEvidence() {
        if (!this.consultationActive) return null;
        
        const unused = this.kb.evidences.filter(ev => !ev.used);
        if (unused.length === 0) return null;
        
        // Выбираем вопрос с максимальной информационной ценностью
        let bestEvidence = null;
        let maxCost = -1;
        
        for (const ev of unused) {
            const cost = this.calculateEvidenceCost(ev.id);
            if (cost > maxCost) {
                maxCost = cost;
                bestEvidence = ev;
            }
        }
        
        return bestEvidence;
    }

    // Обновление вероятностей по теореме Байеса
    updateProbabilities(evidence, answer) {
        const evId = evidence.id;
        
        // Сохраняем ответ
        evidence.answer = answer;
        evidence.used = true;
        evidence.timestamp = new Date();
        this.answerHistory.push({
            evidenceId: evId,
            answer: answer,
            timestamp: evidence.timestamp
        });
        
        // Обновление для каждой гипотезы
        for (const h of this.kb.hypotheses) {
            if (!h.evidences.has(evId)) continue;
            
            const { py, pn } = h.evidences.get(evId);
            const p_h = h.currentProb;
            const p_not_h = 1 - p_h;
            
            if (this.answerMode === "KU") {
                // Режим коэффициента уверенности
                const cf = answer; // от -5 до +5
                
                if (Math.abs(cf) < 0.01) {
                    // Ответ "Не знаю" - не меняем вероятность
                    continue;
                }
                
                const alpha = Math.abs(cf) / this.cfMax; // от 0 до 1
                let num, den;
                
                if (cf > 0) {
                    // Положительный ответ
                    num = p_h * Math.pow(py, alpha);
                    den = num + p_not_h * Math.pow(pn, alpha);
                } else {
                    // Отрицательный ответ
                    num = p_h * Math.pow(1 - py, alpha);
                    den = num + p_not_h * Math.pow(1 - pn, alpha);
                }
                
                h.currentProb = den > 1e-12 ? num / den : p_h;
                
            } else {
                // Режим прямой вероятности
                const p_e_user = Math.max(0, Math.min(1, answer));
                const num = p_e_user * py * p_h;
                const den = num + (1 - p_e_user) * pn * p_not_h;
                
                h.currentProb = den > 1e-12 ? num / den : p_h;
            }
        }
        
        // Нормализация вероятностей
        this.normalizeProbabilities();
        
        // Обновление статистики
        this.updateStats();
    }

    // Нормализация вероятностей (сумма = 1)
    normalizeProbabilities() {
        const total = this.kb.hypotheses.reduce((sum, h) => sum + h.currentProb, 0);
        
        if (total > 1e-12) {
            for (const h of this.kb.hypotheses) {
                h.currentProb /= total;
            }
        }
    }

    // Обновление статистики
    updateStats() {
        this.stats.answeredQuestions = this.kb.evidences.filter(ev => ev.used).length;
        
        if (this.consultationStartTime) {
            this.stats.consultationTime = Math.floor((Date.now() - this.consultationStartTime) / 1000);
        }
        
        // Расчет уверенности (разница между лучшей и второй гипотезой)
        const sorted = [...this.kb.hypotheses].sort((a, b) => b.currentProb - a.currentProb);
        if (sorted.length >= 2) {
            this.stats.certainty = sorted[0].currentProb - sorted[1].currentProb;
        } else if (sorted.length === 1) {
            this.stats.certainty = sorted[0].currentProb;
        }
    }

    // Начало консультации
    startConsultation() {
        if (!this.kb.loaded) {
            this.addLog("Нельзя начать консультацию: база знаний не загружена", "error");
            return null;
        }
        
        // Сброс состояний
        this.kb.evidences.forEach(ev => {
            ev.used = false;
            ev.answer = null;
            ev.timestamp = null;
        });
        
        this.kb.hypotheses.forEach(h => {
            h.currentProb = h.prior;
        });
        
        this.consultationActive = true;
        this.consultationStartTime = Date.now();
        this.currentEvidence = null;
        this.answerHistory = [];
        
        // Сброс статистики
        this.stats = {
            totalQuestions: this.kb.evidences.length,
            answeredQuestions: 0,
            consultationTime: 0,
            certainty: 0
        };
        
        this.addLog("Консультация начата", "system");
        this.addLog(`Цель: подобрать рецепт из ${this.kb.hypotheses.length} возможных вариантов`, "info");
        
        return this.getNextEvidence();
    }

    // Отмена последнего ответа
    cancelLastAnswer() {
        const answered = this.kb.evidences.filter(ev => ev.used);
        if (answered.length === 0) return null;
        
        const lastEvidence = answered[answered.length - 1];
        
        // Сбрасываем состояние
        lastEvidence.used = false;
        lastEvidence.answer = null;
        lastEvidence.timestamp = null;
        
        // Удаляем из истории
        this.answerHistory = this.answerHistory.filter(a => a.evidenceId !== lastEvidence.id);
        
        // Перезапускаем консультацию с сохранением предыдущих ответов
        this.consultationStartTime = Date.now();
        this.kb.hypotheses.forEach(h => {
            h.currentProb = h.prior;
        });
        
        // Повторно применяем все ответы кроме последнего
        for (const ev of this.kb.evidences) {
            if (ev.used && ev.answer !== null) {
                this.updateProbabilities(ev, ev.answer);
            }
        }
        
        this.addLog(`Отменен ответ на вопрос: ${lastEvidence.id}. ${lastEvidence.text}`, "warning");
        
        return this.getNextEvidence();
    }

    // Получение отсортированного списка гипотез
    getSortedHypotheses() {
        return [...this.kb.hypotheses].sort((a, b) => b.currentProb - a.currentProb);
    }

    // Получение лучшей гипотезы
    getBestHypothesis() {
        const sorted = this.getSortedHypotheses();
        return sorted.length > 0 ? sorted[0] : null;
    }

    // Проверка завершения консультации
    isConsultationComplete() {
        if (!this.consultationActive) return true;
        
        const best = this.getBestHypothesis();
        if (!best) return true;
        
        // Консультация считается завершенной, если:
        // 1. Отвечены все вопросы
        // 2. Уверенность превышает порог (например, 0.8)
        // 3. Разница между первой и второй гипотезами значительна
        const sorted = this.getSortedHypotheses();
        
        if (this.stats.answeredQuestions >= this.stats.totalQuestions) {
            return true;
        }
        
        if (sorted.length >= 2) {
            const diff = sorted[0].currentProb - sorted[1].currentProb;
            if (diff > 0.5 && sorted[0].currentProb > 0.7) {
                return true;
            }
        }
        
        return false;
    }

    // Сохранение отчета
    saveReport() {
        if (!this.consultationActive && this.stats.answeredQuestions === 0) {
            throw new Error("Нет данных для отчета. Проведите консультацию.");
        }
        
        const now = new Date();
        const timestamp = now.toLocaleString('ru-RU');
        const duration = this.formatDuration(this.stats.consultationTime);
        
        let report = "=".repeat(70) + "\n";
        report += "           ОТЧЁТ О КОНСУЛЬТАЦИИ - КУЛИНАРНЫЙ ЭКСПЕРТ           \n";
        report += "=".repeat(70) + "\n\n";
        
        report += `Дата и время: ${timestamp}\n`;
        report += `Длительность: ${duration}\n`;
        report += `База знаний: ${this.kb.filename || "Неизвестно"}\n`;
        report += `Режим ответа: ${this.answerMode === "KU" ? "Коэффициент уверенности" : "Прямая вероятность"}\n`;
        report += "-".repeat(70) + "\n\n";
        
        report += "ОПИСАНИЕ БАЗЫ ЗНАНИЙ:\n";
        report += "-".repeat(70) + "\n";
        report += this.kb.description + "\n\n";
        
        report += "ОТВЕЧЕННЫЕ ВОПРОСЫ:\n";
        report += "-".repeat(70) + "\n";
        
        const answered = this.kb.evidences.filter(ev => ev.used);
        if (answered.length === 0) {
            report += "Вопросы не задавались\n\n";
        } else {
            answered.forEach(ev => {
                const mode = this.answerMode === "KU" ? "КУ" : "Вероятность";
                report += `${ev.id.toString().padStart(3)}. ${ev.text}\n`;
                report += `    Ответ: ${ev.answer} (${mode})\n\n`;
            });
        }
        
        report += "\n" + "=".repeat(70) + "\n";
        report += "          РЕЗУЛЬТАТЫ ПОДБОРА КУЛИНАРНЫХ РЕЦЕПТОВ          \n";
        report += "=".repeat(70) + "\n\n";
        
        const sortedHypotheses = this.getSortedHypotheses();
        
        // Лучший результат
        const best = sortedHypotheses[0];
        if (best) {
            report += "ЛУЧШИЙ ВАРИАНТ:\n";
            report += "-".repeat(70) + "\n";
            report += `${best.name} - ${(best.currentProb * 100).toFixed(2)}%\n\n`;
            
            // Ключевые подтверждающие факторы
            report += "ПОДТВЕРЖДАЮЩИЕ ФАКТОРЫ:\n";
            const confirmingFactors = [];
            answered.forEach(ev => {
                if (best.evidences.has(ev.id)) {
                    const { py } = best.evidences.get(ev.id);
                    if (py > 0.7 && ev.answer > 0) {
                        confirmingFactors.push(`${ev.text} (сила: ${py})`);
                    }
                }
            });
            
            if (confirmingFactors.length > 0) {
                confirmingFactors.forEach(factor => {
                    report += `  ✓ ${factor}\n`;
                });
            } else {
                report += "  Нет явно подтверждающих факторов\n";
            }
            report += "\n";
        }
        
        // Все результаты
        report += "ВСЕ ВАРИАНТЫ (отсортированы по вероятности):\n";
        report += "-".repeat(70) + "\n";
        
        sortedHypotheses.forEach((h, index) => {
            const pct = h.currentProb * 100;
            const barLength = 40;
            const filled = Math.round((pct / 100) * barLength);
            const bar = "█".repeat(filled) + "░".repeat(barLength - filled);
            
            report += `${(index + 1).toString().padStart(2)}. ${h.name.padEnd(40)} ${pct.toFixed(2).padStart(6)}% |${bar}|\n`;
        });
        
        report += "\n" + "=".repeat(70) + "\n";
        report += "              СТАТИСТИКА КОНСУЛЬТАЦИИ              \n";
        report += "=".repeat(70) + "\n\n";
        
        report += `Всего вопросов: ${this.stats.totalQuestions}\n`;
        report += `Отвечено вопросов: ${this.stats.answeredQuestions}\n`;
        report += `Процент завершения: ${((this.stats.answeredQuestions / this.stats.totalQuestions) * 100).toFixed(1)}%\n`;
        report += `Уверенность системы: ${(this.stats.certainty * 100).toFixed(1)}%\n`;
        report += `Время консультации: ${duration}\n`;
        
        report += "\n" + "=".repeat(70) + "\n";
        report += "                 ИСТОРИЯ КОНСУЛЬТАЦИИ                 \n";
        report += "=".repeat(70) + "\n\n";
        
        if (this.consultationLog.length === 0) {
            report += "История пуста\n";
        } else {
            this.consultationLog.forEach(entry => {
                report += `[${entry.time}] ${entry.message}\n`;
            });
        }
        
        report += "\n" + "=".repeat(70) + "\n";
        report += "                 КОНЕЦ ОТЧЁТА                 \n";
        report += "=".repeat(70) + "\n";
        
        return report;
    }

    // Добавление записи в лог
    addLog(message, type = "info") {
        const time = new Date().toLocaleTimeString('ru-RU');
        this.consultationLog.push({
            time,
            message,
            type
        });
        
        // Ограничиваем размер лога
        if (this.consultationLog.length > 100) {
            this.consultationLog = this.consultationLog.slice(-100);
        }
    }

    // Форматирование времени
    formatDuration(seconds) {
        if (!seconds) return "00:00";
        
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        } else {
            return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
    }

    // Смена режима ответа
    toggleAnswerMode() {
        this.answerMode = this.answerMode === "KU" ? "PROB" : "KU";
        this.addLog(`Режим ответа изменен на: ${this.answerMode === "KU" ? "Коэффициент уверенности" : "Прямая вероятность"}`, "system");
        return this.answerMode;
    }

    // Получение статистики
    getStats() {
        return {
            ...this.stats,
            totalDishes: this.kb.hypotheses.length,
            progress: this.stats.totalQuestions > 0 ? (this.stats.answeredQuestions / this.stats.totalQuestions) * 100 : 0,
            mode: this.answerMode === "KU" ? "Коэффициент уверенности" : "Вероятность"
        };
    }

    // Сброс системы
    reset() {
        this.kb = new KnowledgeBase();
        this.consultationActive = false;
        this.currentEvidence = null;
        this.answerHistory = [];
        this.consultationLog = [];
        this.consultationStartTime = null;
        this.stats = {
            totalQuestions: 0,
            answeredQuestions: 0,
            consultationTime: 0,
            certainty: 0
        };
        
        this.addLog("Система полностью сброшена", "system");
    }
}