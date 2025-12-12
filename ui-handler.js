// Основной обработчик интерфейса
class UIHandler {
    constructor() {
        this.expertSystem = new ExpertSystem();
        this.currentQuestion = null;
        this.updateInterval = null;
        
        this.initializeElements();
        this.bindEvents();
        this.initializeUI();
    }
    
    // Инициализация элементов DOM
    initializeElements() {
        // Основные элементы
        this.elements = {
            // Описание БЗ
            kbDescription: document.getElementById('kb-description'),
            kbStats: document.getElementById('kb-stats'),
            
            // Вопросы
            questionText: document.getElementById('question-text'),
            questionCounter: document.getElementById('question-counter'),
            
            // Режимы ответа
            modeKU: document.getElementById('mode-ku'),
            modeProb: document.getElementById('mode-prob'),
            modeExplanation: document.getElementById('mode-explanation'),
            
            // Интерфейс КУ
            kuInterface: document.getElementById('ku-interface'),
            confidenceSlider: document.getElementById('confidence-slider'),
            kuValue: document.getElementById('ku-value'),
            valueBar: document.getElementById('value-bar'),
            
            // Интерфейс вероятности
            probInterface: document.getElementById('prob-interface'),
            probabilitySlider: document.getElementById('probability-slider'),
            probabilityInput: document.getElementById('probability-input'),
            
            // Кнопки
            submitAnswer: document.getElementById('submit-answer'),
            skipQuestion: document.getElementById('skip-question'),
            loadKB: document.getElementById('load-kb-btn'),
            startConsultation: document.getElementById('start-consultation-btn'),
            cancelLast: document.getElementById('cancel-last-btn'),
            saveReport: document.getElementById('save-report-btn'),
            resetAll: document.getElementById('reset-all-btn'),
            showDetails: document.getElementById('show-details'),
            exportResults: document.getElementById('export-results'),
            clearLog: document.getElementById('clear-log'),
            
            // Результаты
            resultsList: document.getElementById('results-list'),
            resultsPlaceholder: document.getElementById('results-placeholder'),
            resultsCount: document.getElementById('results-count'),
            bestDish: document.getElementById('best-dish'),
            bestConfidence: document.getElementById('best-confidence'),
            
            // Прогресс
            progressFill: document.getElementById('progress-fill'),
            progressPercent: document.getElementById('progress-percent'),
            questionsAnswered: document.getElementById('questions-answered'),
            totalQuestions: document.getElementById('total-questions'),
            
            // Статистика
            statTime: document.getElementById('stat-time'),
            statAnswered: document.getElementById('stat-answered'),
            statDishes: document.getElementById('stat-dishes'),
            statCertainty: document.getElementById('stat-certainty'),
            
            // Лог
            consultationLog: document.getElementById('consultation-log'),
            
            // Настройки
            autoAdvance: document.getElementById('auto-advance'),
            showExplanations: document.getElementById('show-explanations'),
            
            // Модальные окна
            helpModal: document.getElementById('help-modal'),
            aboutModal: document.getElementById('about-modal'),
            modalCloses: document.querySelectorAll('.modal-close'),
            showHelp: document.getElementById('show-help'),
            showAbout: document.getElementById('show-about')
        };
    }
    
    // Привязка событий
    bindEvents() {
        // Кнопки управления
        this.elements.loadKB.addEventListener('click', () => this.loadKnowledgeBase());
        this.elements.startConsultation.addEventListener('click', () => this.startConsultation());
        this.elements.cancelLast.addEventListener('click', () => this.cancelLastAnswer());
        this.elements.saveReport.addEventListener('click', () => this.saveReport());
        this.elements.resetAll.addEventListener('click', () => this.resetSystem());
        this.elements.submitAnswer.addEventListener('click', () => this.submitAnswer());
        this.elements.skipQuestion.addEventListener('click', () => this.skipQuestion());
        this.elements.showDetails.addEventListener('click', () => this.showDetails());
        this.elements.exportResults.addEventListener('click', () => this.exportResults());
        this.elements.clearLog.addEventListener('click', () => this.clearLog());
        
        // Смена режима
        this.elements.modeKU.addEventListener('click', () => this.setAnswerMode('KU'));
        this.elements.modeProb.addEventListener('click', () => this.setAnswerMode('PROB'));
        
        // Слайдеры
        this.elements.confidenceSlider.addEventListener('input', (e) => this.updateKUValue(e.target.value));
        this.elements.probabilitySlider.addEventListener('input', (e) => {
            const value = e.target.value / 100;
            this.elements.probabilityInput.value = value.toFixed(2);
        });
        this.elements.probabilityInput.addEventListener('input', (e) => {
            let value = parseFloat(e.target.value);
            if (isNaN(value)) value = 0.5;
            value = Math.max(0, Math.min(1, value));
            e.target.value = value.toFixed(2);
            this.elements.probabilitySlider.value = value * 100;
        });
        
        // Горячие клавиши
        document.addEventListener('keydown', (e) => this.handleKeyPress(e));
        
        // Модальные окна
        this.elements.showHelp.addEventListener('click', (e) => {
            e.preventDefault();
            this.showModal(this.elements.helpModal);
        });
        
        this.elements.showAbout.addEventListener('click', (e) => {
            e.preventDefault();
            this.showModal(this.elements.aboutModal);
        });
        
        this.elements.modalCloses.forEach(close => {
            close.addEventListener('click', () => this.closeModals());
        });
        
        // Клик вне модального окна
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModals();
            }
        });

        document.getElementById('show-converter').addEventListener('click', (e) => {
            e.preventDefault();
            this.showConverter();
        });

    }
    
    // Инициализация UI
    initializeUI() {
        // Установка начального режима
        this.setAnswerMode('KU');
        
        // Обновление интерфейса
        this.updateUI();
        
        // Запуск периодического обновления
        this.updateInterval = setInterval(() => this.updateUI(), 1000);
    }
    
    // Загрузка базы знаний
    async loadKnowledgeBase() {
        try {
            // Создаем input для выбора файла
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.mkb,.txt';
            
            input.onchange = async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                
                try {
                    const success = await this.expertSystem.loadKnowledgeBase(file);
                    if (success) {
                        this.updateKBInfo();
                        this.enableConsultation();
                        this.showNotification(`База знаний "${file.name}" успешно загружена`, 'success');
                    } else {
                        this.showNotification('Ошибка загрузки базы знаний', 'error');
                    }
                } catch (error) {
                    console.error('Ошибка загрузки:', error);
                    this.showNotification(`Ошибка: ${error.message}`, 'error');
                }
            };
            
            input.click();
            
        } catch (error) {
            this.showNotification(`Ошибка: ${error.message}`, 'error');
        }
    }
    
    // Начало консультации
    startConsultation() {
        if (!this.expertSystem.kb.loaded) {
            this.showNotification('Сначала загрузите базу знаний', 'warning');
            return;
        }
        
        this.currentQuestion = this.expertSystem.startConsultation();
        if (this.currentQuestion) {
            this.showQuestion(this.currentQuestion);
            this.enableAnswerControls();
            this.updateResults();
            this.showNotification('Консультация начата. Отвечайте на вопросы.', 'info');
        } else {
            this.showNotification('Не удалось начать консультацию', 'error');
        }
    }
    
    // Отображение вопроса
    showQuestion(evidence) {
        if (!evidence) return;
        
        this.elements.questionText.innerHTML = `
            <div class="question-content">
                <div class="question-number">Вопрос ${evidence.id}</div>
                <div class="question-body">${evidence.text}</div>
            </div>
        `;
        
        this.elements.questionCounter.textContent = `#${evidence.id}`;
        this.currentQuestion = evidence;
        
        // Сброс значений интерфейса
        this.elements.confidenceSlider.value = 0;
        this.updateKUValue(0);
        this.elements.probabilityInput.value = "0.50";
        this.elements.probabilitySlider.value = 50;
        
        // Фокус на кнопку ответа
        this.elements.submitAnswer.focus();
    }
    
    // Отправка ответа
    submitAnswer() {
        if (!this.currentQuestion || !this.expertSystem.consultationActive) {
            this.showNotification('Нет активного вопроса', 'warning');
            return;
        }
        
        try {
            let answer;
            
            if (this.expertSystem.answerMode === 'KU') {
                answer = parseFloat(this.elements.confidenceSlider.value);
                if (isNaN(answer)) {
                    throw new Error('Некорректное значение КУ');
                }
            } else {
                answer = parseFloat(this.elements.probabilityInput.value);
                if (isNaN(answer) || answer < 0 || answer > 1) {
                    throw new Error('Вероятность должна быть от 0.0 до 1.0');
                }
            }
            
            // Обновление вероятностей
            this.expertSystem.updateProbabilities(this.currentQuestion, answer);
            
            // Получение следующего вопроса
            const nextQuestion = this.expertSystem.getNextEvidence();
            
            // Проверка завершения консультации
            if (this.expertSystem.isConsultationComplete() || !nextQuestion) {
                this.finishConsultation();
            } else if (this.elements.autoAdvance.checked) {
                this.currentQuestion = nextQuestion;
                this.showQuestion(nextQuestion);
            } else {
                this.currentQuestion = null;
                this.elements.questionText.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-check-circle"></i>
                        <p>Ответ принят. Нажмите "Далее" для продолжения</p>
                    </div>
                `;
            }
            
            // Обновление интерфейса
            this.updateResults();
            this.updateStats();
            
            // Логирование
            const mode = this.expertSystem.answerMode === 'KU' ? 'КУ' : 'Вероятность';
            this.addLog(`Ответ на вопрос ${this.currentQuestion?.id || '?'}: ${answer.toFixed(2)} (${mode})`, 'answer');
            
        } catch (error) {
            this.showNotification(`Ошибка: ${error.message}`, 'error');
        }
    }
    
    // Пропуск вопроса
    skipQuestion() {
        if (!this.currentQuestion) return;
        
        this.addLog(`Пропущен вопрос: ${this.currentQuestion.id}. ${this.currentQuestion.text}`, 'warning');
        
        const nextQuestion = this.expertSystem.getNextEvidence();
        if (nextQuestion) {
            this.currentQuestion = nextQuestion;
            this.showQuestion(nextQuestion);
        } else {
            this.finishConsultation();
        }
    }
    
    // Отмена последнего ответа
    cancelLastAnswer() {
        const nextQuestion = this.expertSystem.cancelLastAnswer();
        if (nextQuestion) {
            this.currentQuestion = nextQuestion;
            this.showQuestion(nextQuestion);
            this.updateResults();
            this.updateStats();
            this.showNotification('Последний ответ отменен', 'info');
        } else {
            this.showNotification('Нет ответов для отмены', 'warning');
        }
    }
    
    // Завершение консультации
    finishConsultation() {
        this.expertSystem.consultationActive = false;
        this.currentQuestion = null;
        
        this.elements.questionText.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-flag-checkered"></i>
                <p>Консультация завершена! Результаты ниже.</p>
            </div>
        `;
        
        this.elements.questionCounter.textContent = 'Завершено';
        this.disableAnswerControls();
        
        // Активация кнопок отчета
        this.elements.saveReport.disabled = false;
        this.elements.showDetails.disabled = false;
        this.elements.exportResults.disabled = false;
        
        this.showNotification('Консультация завершена. Результаты готовы.', 'success');
        this.addLog('Консультация завершена', 'system');
        
        // Показ лучшего результата
        const best = this.expertSystem.getBestHypothesis();
        if (best) {
            this.addLog(`Лучший вариант: ${best.name} (${(best.currentProb * 100).toFixed(1)}%)`, 'success');
        }
    }
    
    // Сохранение отчета
    saveReport() {
        try {
            const report = this.expertSystem.saveReport();
            
            // Создаем Blob и ссылку для скачивания
            const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = `отчет-консультации-${new Date().toISOString().slice(0, 10)}.txt`;
            
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            
            URL.revokeObjectURL(url);
            
            this.showNotification('Отчет успешно сохранен', 'success');
            this.addLog('Отчет консультации сохранен', 'info');
            
        } catch (error) {
            this.showNotification(`Ошибка сохранения отчета: ${error.message}`, 'error');
        }
    }
    
    // Экспорт результатов
    exportResults() {
        const sorted = this.expertSystem.getSortedHypotheses();
        if (sorted.length === 0) {
            this.showNotification('Нет результатов для экспорта', 'warning');
            return;
        }
        
        let csv = 'Ранг;Блюдо;Вероятность%\n';
        sorted.forEach((h, i) => {
            csv += `${i + 1};${h.name};${(h.currentProb * 100).toFixed(2)}\n`;
        });
        
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `результаты-${new Date().toISOString().slice(0, 10)}.csv`;
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
        URL.revokeObjectURL(url);
        
        this.showNotification('Результаты экспортированы в CSV', 'success');
    }
    
    // Показать подробности
    showDetails() {
        const best = this.expertSystem.getBestHypothesis();
        if (!best) {
            this.showNotification('Нет данных для отображения', 'warning');
            return;
        }
        
        let details = `📊 Подробная информация по "${best.name}":\n\n`;
        details += `Текущая вероятность: ${(best.currentProb * 100).toFixed(2)}%\n`;
        details += `Априорная вероятность: ${(best.prior * 100).toFixed(2)}%\n\n`;
        
        details += '📈 Влияние ответов:\n';
        
        const answered = this.expertSystem.kb.evidences.filter(ev => ev.used);
        answered.forEach(ev => {
            if (best.evidences.has(ev.id)) {
                const { py, pn } = best.evidences.get(ev.id);
                details += `• "${ev.text}" (Ответ: ${ev.answer}) - py=${py}, pn=${pn}\n`;
            }
        });
        
        alert(details);
    }
    
    // Сброс системы
    resetSystem() {
        if (confirm('Вы уверены, что хотите сбросить систему? Все несохраненные данные будут потеряны.')) {
            this.expertSystem.reset();
            this.currentQuestion = null;
            this.updateUI();
            this.showNotification('Система сброшена', 'info');
        }
    }
    
    // Очистка лога
    clearLog() {
        this.expertSystem.consultationLog = [];
        this.updateLog();
        this.addLog('История консультации очищена', 'system');
    }
    
    // Обновление значения КУ
    updateKUValue(value) {
        const numValue = parseFloat(value);
        this.elements.kuValue.textContent = numValue.toFixed(1);
        
        // Обновление индикатора
        const percent = ((numValue + 5) / 10) * 100;
        this.elements.valueBar.style.width = `${percent}%`;
        
        // Изменение цвета индикатора
        if (numValue < -2) {
            this.elements.valueBar.style.background = 'linear-gradient(90deg, #ef476f, #ff6b6b)';
        } else if (numValue < 2) {
            this.elements.valueBar.style.background = 'linear-gradient(90deg, #ff6b6b, #ffd166)';
        } else {
            this.elements.valueBar.style.background = 'linear-gradient(90deg, #ffd166, #06d6a0)';
        }
    }
    
    // Установка режима ответа
    setAnswerMode(mode) {
        this.expertSystem.answerMode = mode;
        
        if (mode === 'KU') {
            this.elements.modeKU.classList.add('active');
            this.elements.modeProb.classList.remove('active');
            this.elements.kuInterface.style.display = 'block';
            this.elements.probInterface.style.display = 'none';
            this.elements.modeExplanation.textContent = 'От -5 (точно нет) до +5 (точно да)';
        } else {
            this.elements.modeProb.classList.add('active');
            this.elements.modeKU.classList.remove('active');
            this.elements.kuInterface.style.display = 'none';
            this.elements.probInterface.style.display = 'block';
            this.elements.modeExplanation.textContent = 'От 0.0 (точно нет) до 1.0 (точно да)';
        }
        
        this.addLog(`Режим ответа изменен: ${mode === 'KU' ? 'Коэффициент уверенности' : 'Вероятность'}`, 'system');
    }
    
    // Обновление информации о БЗ
    updateKBInfo() {
        const kb = this.expertSystem.kb;
        
        if (kb.loaded) {
            // Отображение описания
            this.elements.kbDescription.textContent = kb.description;
            
            // Статистика в шапке
            this.elements.kbStats.textContent = `${kb.evidences.length} вопросов, ${kb.hypotheses.length} блюд`;
            this.elements.totalQuestions.textContent = kb.evidences.length;
            this.elements.statDishes.textContent = kb.hypotheses.length;
            
        } else {
            this.elements.kbDescription.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-cloud-upload-alt"></i>
                    <p>Загрузите базу знаний для начала работы</p>
                </div>
            `;
            this.elements.kbStats.textContent = 'БЗ не загружена';
        }
    }
    
    // Обновление результатов
    updateResults() {
        const sorted = this.expertSystem.getSortedHypotheses();
        
        if (sorted.length === 0) {
            this.elements.resultsList.style.display = 'none';
            this.elements.resultsPlaceholder.style.display = 'block';
            this.elements.resultsCount.textContent = '0 блюд';
            this.elements.bestDish.textContent = '—';
            this.elements.bestConfidence.textContent = '0%';
            return;
        }
        
        this.elements.resultsPlaceholder.style.display = 'none';
        this.elements.resultsList.style.display = 'block';
        
        // Очистка списка
        this.elements.resultsList.innerHTML = '';
        
        // Добавление результатов
        sorted.forEach((hypothesis, index) => {
            const percent = hypothesis.currentProb * 100;
            const barPercent = Math.min(100, percent * 1.5); // Усиливаем визуализацию
            
            const item = document.createElement('div');
            item.className = 'result-item';
            item.innerHTML = `
                <div class="result-rank">${index + 1}</div>
                <div class="result-name">${hypothesis.name}</div>
                <div class="result-bar-container">
                    <div class="result-bar-bg">
                        <div class="result-bar" style="width: ${barPercent}%"></div>
                    </div>
                </div>
                <div class="result-percent">${percent.toFixed(1)}%</div>
            `;
            
            this.elements.resultsList.appendChild(item);
        });
        
        // Обновление лучшего результата
        const best = sorted[0];
        this.elements.resultsCount.textContent = `${sorted.length} блюд`;
        this.elements.bestDish.textContent = best.name;
        this.elements.bestConfidence.textContent = `${(best.currentProb * 100).toFixed(1)}%`;
        
        // Обновление цвета бейджа уверенности
        const confidence = best.currentProb * 100;
        if (confidence > 70) {
            this.elements.bestConfidence.style.background = 'linear-gradient(90deg, #06d6a0, #05c592)';
        } else if (confidence > 40) {
            this.elements.bestConfidence.style.background = 'linear-gradient(90deg, #ffd166, #ffc145)';
        } else {
            this.elements.bestConfidence.style.background = 'linear-gradient(90deg, #ff6b6b, #ff4757)';
        }
    }
    
    // Обновление статистики
    updateStats() {
        const stats = this.expertSystem.getStats();
        
        // Время
        this.elements.statTime.textContent = this.expertSystem.formatDuration(stats.consultationTime);
        
        // Отвечено вопросов
        this.elements.statAnswered.textContent = stats.answeredQuestions;
        this.elements.questionsAnswered.textContent = stats.answeredQuestions;
        
        // Прогресс
        const progress = stats.progress;
        this.elements.progressFill.style.width = `${progress}%`;
        this.elements.progressPercent.textContent = `${progress.toFixed(1)}%`;
        
        // Уверенность
        this.elements.statCertainty.textContent = `${(stats.certainty * 100).toFixed(1)}%`;
    }
    
    // Обновление лога
    updateLog() {
        const log = this.expertSystem.consultationLog;
        this.elements.consultationLog.innerHTML = '';
        
        log.forEach(entry => {
            const logEntry = document.createElement('div');
            logEntry.className = `log-entry ${entry.type}`;
            logEntry.innerHTML = `
                <div class="log-time">${entry.time}</div>
                <div class="log-message">${entry.message}</div>
            `;
            this.elements.consultationLog.appendChild(logEntry);
        });
        
        // Прокрутка к последнему сообщению
        this.elements.consultationLog.scrollTop = this.elements.consultationLog.scrollHeight;
    }
    
    // Добавление записи в лог
    addLog(message, type = 'info') {
        this.expertSystem.addLog(message, type);
        this.updateLog();
    }
    
    // Обновление всего UI
    updateUI() {
        this.updateKBInfo();
        this.updateResults();
        this.updateStats();
        this.updateLog();
        
        // Обновление состояния кнопок
        this.updateButtonStates();
    }
    
    // Обновление состояний кнопок
    updateButtonStates() {
        const es = this.expertSystem;
        
        // Кнопка начала консультации
        this.elements.startConsultation.disabled = !es.kb.loaded;
        
        // Кнопка отмены
        this.elements.cancelLast.disabled = es.stats.answeredQuestions === 0;
        
        // Кнопка сохранения отчета
        this.elements.saveReport.disabled = es.stats.answeredQuestions === 0;
        
        // Кнопка ответа
        this.elements.submitAnswer.disabled = !es.consultationActive || !this.currentQuestion;
    }
    
    // Включение элементов консультации
    enableConsultation() {
        this.elements.startConsultation.disabled = false;
    }
    
    // Включение элементов ответа
    enableAnswerControls() {
        this.elements.submitAnswer.disabled = false;
        this.elements.skipQuestion.disabled = false;
    }
    
    // Отключение элементов ответа
    disableAnswerControls() {
        this.elements.submitAnswer.disabled = true;
        this.elements.skipQuestion.disabled = true;
    }
    
    // Обработка горячих клавиш
    handleKeyPress(e) {
        // Предотвращаем срабатывание в полях ввода
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }
        
        switch (e.key) {
            case 'F2':
                e.preventDefault();
                this.loadKnowledgeBase();
                break;
                
            case 'F3':
                e.preventDefault();
                this.startConsultation();
                break;
                
            case 'F4':
                e.preventDefault();
                this.saveReport();
                break;
                
            case 'F8':
                e.preventDefault();
                this.setAnswerMode(this.expertSystem.answerMode === 'KU' ? 'PROB' : 'KU');
                break;
                
            case 'Enter':
                if (this.currentQuestion && this.expertSystem.consultationActive) {
                    e.preventDefault();
                    this.submitAnswer();
                }
                break;
                
            case 'Escape':
                e.preventDefault();
                this.closeModals();
                break;
        }
    }
    
    // Показать модальное окно
    showModal(modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden';
    }
    
    // Закрыть модальные окна
    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
        document.body.style.overflow = 'auto';
    }
    
    // Показать уведомление
    showNotification(message, type = 'info') {
        // Создаем элемент уведомления
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-icon">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
            </div>
            <div class="notification-content">${message}</div>
            <button class="notification-close">&times;</button>
        `;
        
        // Добавляем стили
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#06d6a0' : type === 'error' ? '#ef476f' : type === 'warning' ? '#ffd166' : '#118ab2'};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            gap: 15px;
            z-index: 10000;
            box-shadow: 0 5px 15px rgba(0,0,0,0.2);
            animation: slideInRight 0.3s ease;
            max-width: 400px;
        `;
        
        // Анимация
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOutRight {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
        
        // Кнопка закрытия
        const closeBtn = notification.querySelector('.notification-close');
        closeBtn.addEventListener('click', () => {
            notification.style.animation = 'slideOutRight 0.3s ease forwards';
            setTimeout(() => notification.remove(), 300);
        });
        
        // Автоматическое закрытие
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease forwards';
                setTimeout(() => notification.remove(), 300);
            }
        }, 5000);
        
        document.body.appendChild(notification);
    }

    showConverter() {
        this.elements.converterModal = document.getElementById('converter-modal');
        this.elements.converterModal.style.display = 'flex';
        this.resetConverter();
    }

    resetConverter() {
        this.converterFile = null;
        this.convertedText = null;
        
        document.getElementById('selected-filename').textContent = 'Файл не выбран';
        document.getElementById('original-text').textContent = '';
        document.getElementById('converted-text').textContent = '';
        document.getElementById('convert-btn').disabled = true;
        document.getElementById('download-btn').disabled = true;
        document.getElementById('load-converted-btn').disabled = true;
        
        this.updateConverterStatus('Выберите файл для начала конвертации', 'info');
        
        // Привязка событий для конвертера
        const fileInput = document.getElementById('converter-file-input');
        fileInput.value = '';
        
        fileInput.addEventListener('change', (e) => this.handleConverterFileSelect(e));
        document.getElementById('convert-btn').addEventListener('click', () => this.convertFile());
        document.getElementById('download-btn').addEventListener('click', () => this.downloadConvertedFile());
        document.getElementById('load-converted-btn').addEventListener('click', () => this.loadConvertedFile());
    }

    handleConverterFileSelect(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        this.converterFile = file;
        document.getElementById('selected-filename').textContent = file.name;
        document.getElementById('convert-btn').disabled = false;
        
        // Показываем оригинальный текст
        const reader = new FileReader();
        reader.onload = (e) => {
            document.getElementById('original-text').textContent = e.target.result;
        };
        reader.readAsText(file);
        
        this.updateConverterStatus(`Файл "${file.name}" выбран. Нажмите "Конвертировать"`, 'info');
    }

    convertFile() {
        if (!this.converterFile) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const binary = e.target.result;
                let converted = '';
                
                // Конвертация Windows-1251 → UTF-8
                for (let i = 0; i < binary.length; i++) {
                    const charCode = binary.charCodeAt(i);
                    if (charCode < 128) {
                        converted += binary[i];
                    } else {
                        // Таблица конвертации для русских букв
                        if (charCode >= 192 && charCode <= 223) {
                            // А-Я
                            converted += String.fromCharCode(charCode + 848);
                        } else if (charCode >= 224 && charCode <= 255) {
                            // а-я
                            converted += String.fromCharCode(charCode + 848);
                        } else if (charCode === 168) {
                            converted += 'Ё';
                        } else if (charCode === 184) {
                            converted += 'ё';
                        } else if (charCode === 185) {
                            converted += '№';
                        } else {
                            converted += binary[i];
                        }
                    }
                }
                
                this.convertedText = converted;
                document.getElementById('converted-text').textContent = converted;
                
                document.getElementById('download-btn').disabled = false;
                document.getElementById('load-converted-btn').disabled = false;
                
                this.updateConverterStatus('Файл успешно сконвертирован в UTF-8', 'success');
                
            } catch (error) {
                this.updateConverterStatus(`Ошибка конвертации: ${error.message}`, 'error');
            }
        };
        
        reader.readAsBinaryString(this.converterFile);
        this.updateConverterStatus('Конвертация...', 'info');
    }

    downloadConvertedFile() {
        if (!this.convertedText) return;
        
        const blob = new Blob([this.convertedText], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `utf8-${this.converterFile.name}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.updateConverterStatus(`Файл сохранен как "utf8-${this.converterFile.name}"`, 'success');
    }

    loadConvertedFile() {
        if (!this.convertedText) return;
        
        // Создаем виртуальный файл из сконвертированного текста
        const blob = new Blob([this.convertedText], { type: 'text/plain' });
        const file = new File([blob], `utf8-${this.converterFile.name}`, { type: 'text/plain' });
        
        // Закрываем модальное окно
        this.closeModal(this.elements.converterModal);
        
        // Загружаем файл в систему
        this.expertSystem.loadKnowledgeBase(file).then(success => {
            if (success) {
                this.updateKBInfo();
                this.enableConsultation();
                this.showNotification('Сконвертированный файл успешно загружен', 'success');
            }
        });
    }

    updateConverterStatus(message, type = 'info') {
        const statusEl = document.getElementById('converter-status');
        statusEl.textContent = message;
        statusEl.className = 'status-message ' + type;
        
        // Добавляем иконку
        let icon = 'info-circle';
        if (type === 'success') icon = 'check-circle';
        if (type === 'error') icon = 'exclamation-circle';
        if (type === 'warning') icon = 'exclamation-triangle';
        
        statusEl.innerHTML = `<i class="fas fa-${icon}"></i> ${message}`;
    }

    closeModal(modal) {
        if (modal) {
            modal.style.display = 'none';
        }
    }
}


// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.uiHandler = new UIHandler();
});