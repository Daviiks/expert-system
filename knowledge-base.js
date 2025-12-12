// Утилиты для работы с базой знаний

// Валидация базы знаний
class KnowledgeBaseValidator {
    static validate(content) {
        const errors = [];
        const warnings = [];
        
        try {
            const sections = content.split(/\n\s*\n/).filter(s => s.trim());
            
            if (sections.length < 3) {
                errors.push("База знаний должна содержать 3 секции: описание, вопросы и гипотезы");
                return { valid: false, errors, warnings };
            }
            
            // Проверка секции с вопросами
            const questionLines = sections[1].split('\n');
            let hasQuestions = false;
            
            for (let line of questionLines) {
                line = line.trim();
                if (line && !line.toLowerCase().includes("вопросы")) {
                    hasQuestions = true;
                    break;
                }
            }
            
            if (!hasQuestions) {
                errors.push("Секция вопросов пуста или не содержит вопросов");
            }
            
            // Проверка секции с гипотезами
            const hypothesisLines = sections[2].split('\n');
            let hypothesisCount = 0;
            
            for (let line of hypothesisLines) {
                line = line.trim();
                if (!line) continue;
                
                const parts = line.split(',').map(p => p.trim());
                if (parts.length < 3) {
                    warnings.push(`Строка гипотезы пропущена (мало данных): ${line.substring(0, 50)}...`);
                    continue;
                }
                
                hypothesisCount++;
                
                // Проверка априорной вероятности
                const prior = parseFloat(parts[1]);
                if (isNaN(prior)) {
                    errors.push(`Некорректная априорная вероятность в гипотезе: ${parts[0]}`);
                } else if (prior < 0 || prior > 1) {
                    errors.push(`Априорная вероятность вне диапазона [0,1] в гипотезе: ${parts[0]}`);
                }
                
                // Проверка вероятностей свидетельств
                for (let i = 2; i + 2 < parts.length; i += 3) {
                    const evId = parseInt(parts[i]);
                    const py = parseFloat(parts[i + 1]);
                    const pn = parseFloat(parts[i + 2]);
                    
                    if (isNaN(evId) || evId < 0) {
                        errors.push(`Некорректный ID свидетельства в гипотезе: ${parts[0]}`);
                    }
                    
                    if (isNaN(py) || isNaN(pn)) {
                        errors.push(`Некорректные вероятности в гипотезе: ${parts[0]}`);
                    } else {
                        if (py < 0 || py > 1 || pn < 0 || pn > 1) {
                            errors.push(`Вероятности вне диапазона [0,1] в гипотезе: ${parts[0]}, свидетельство: ${evId}`);
                        }
                        
                        if (Math.abs(py - pn) < 0.01) {
                            warnings.push(`Слабое свидетельство в гипотезе "${parts[0]}", вопрос ${evId}: py=${py}, pn=${pn}`);
                        }
                    }
                }
            }
            
            if (hypothesisCount === 0) {
                errors.push("Нет ни одной корректной гипотезы в базе знаний");
            }
            
        } catch (error) {
            errors.push(`Ошибка при анализе базы знаний: ${error.message}`);
        }
        
        return {
            valid: errors.length === 0,
            errors,
            warnings
        };
    }
    
}

// Экспорт функций
window.KnowledgeBaseValidator = KnowledgeBaseValidator;