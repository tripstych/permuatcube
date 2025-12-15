// ============================================
// WORD STATE CLASS - The Permutation Engine
// ============================================
class WordState {
    constructor(initialWord) {
        this.word = initialWord.toUpperCase();
        this.history = [this.word];
    }

    getWord() {
        return this.word;
    }

    getLetters() {
        return this.word.split('');
    }

    // FRONT FACE (Z+): The Shift - Cycle all letters forward
    // ABC -> CAB
    shift() {
        const letters = this.getLetters();
        if (letters.length > 1) {
            const last = letters.pop();
            letters.unshift(last);
            this.word = letters.join('');
            this.history.push(this.word);
        }
        return this.word;
    }

    // BACK FACE (Z-): Shift Backward - Cycle all letters backward
    // ABC -> BCA
    shiftBack() {
        const letters = this.getLetters();
        if (letters.length > 1) {
            const first = letters.shift();
            letters.push(first);
            this.word = letters.join('');
            this.history.push(this.word);
        }
        return this.word;
    }

    // TOP FACE (Y+): Reverse - Reverse the entire string
    // ABC -> CBA
    reverse() {
        this.word = this.getLetters().reverse().join('');
        this.history.push(this.word);
        return this.word;
    }

    // BOTTOM FACE (Y-): Swap First/Last - Swap first and last letters
    swapFirstLast() {
        const letters = this.getLetters();
        if (letters.length > 1) {
            const temp = letters[0];
            letters[0] = letters[letters.length - 1];
            letters[letters.length - 1] = temp;
            this.word = letters.join('');
            this.history.push(this.word);
        }
        return this.word;
    }

    // LEFT FACE (X-): Swap Even - Swap even letter positions (2 & 4, 6 & 8, etc.)
    // EVIL -> ELIV (positions 1 & 3 in 0-indexed)
    swapEven() {
        const letters = this.getLetters();
        
        // Swap pairs: (1,3), (5,7), (9,11)...
        for (let i = 1; i < letters.length - 2; i += 4) {
            if (i + 2 < letters.length) {
                const temp = letters[i];
                letters[i] = letters[i + 2];
                letters[i + 2] = temp;
            }
        }
        
        this.word = letters.join('');
        this.history.push(this.word);
        return this.word;
    }

    // RIGHT FACE (X+): Swap Odd - Swap odd letter positions (1 & 3, 5 & 7, etc.)
    // EVIL -> IVEL (positions 0 & 2 in 0-indexed)
    swapOdd() {
        const letters = this.getLetters();
        
        // Swap pairs: (0,2), (4,6), (8,10)...
        for (let i = 0; i < letters.length - 2; i += 4) {
            if (i + 2 < letters.length) {
                const temp = letters[i];
                letters[i] = letters[i + 2];
                letters[i + 2] = temp;
            }
        }
        
        this.word = letters.join('');
        this.history.push(this.word);
        return this.word;
    }

    reset(newWord) {
        this.word = newWord.toUpperCase();
        this.history = [this.word];
    }
}
