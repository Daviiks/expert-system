function convert() {
        const fileInput = document.getElementById('fileInput');
        const file = fileInput.files[0];
        
        if (!file) {
            alert('Выберите файл');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            const binary = e.target.result;
            let text = '';
            
            // Конвертация Windows-1251 → UTF-8
            for (let i = 0; i < binary.length; i++) {
                const charCode = binary.charCodeAt(i);
                if (charCode < 128) {
                    text += binary[i];
                } else {
                    // Простая таблица конвертации
                    if (charCode >= 192 && charCode <= 223) {
                        text += String.fromCharCode(charCode + 848); // А-Я
                    } else if (charCode >= 224 && charCode <= 255) {
                        text += String.fromCharCode(charCode + 848); // а-я
                    } else if (charCode === 168) {
                        text += 'Ё';
                    } else if (charCode === 184) {
                        text += 'ё';
                    } else {
                        text += binary[i];
                    }
                }
            }
            
            document.getElementById('output').value = text;
        };
        
        reader.readAsBinaryString(file);
    }
    
    function save() {
        const text = document.getElementById('output').value;
        if (!text) {
            alert('Сначала конвертируйте файл');
            return;
        }
        
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'converted-utf8.mkb';
        a.click();
        URL.revokeObjectURL(url);
    }