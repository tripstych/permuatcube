// ============================================
// PUZZLE SOLVER - AI Player
// ============================================
class PuzzleSolver {
    constructor(startWord, targetWord) {
        this.startWord = startWord.toUpperCase();
        this.targetWord = targetWord.toUpperCase();
        this.operations = ['shift', 'shiftBack', 'reverse', 'swapFirstLast', 'swapEven', 'swapOdd'];
        this.solution = null;
    }

    // Breadth-First Search to find shortest solution
    solve() {
        const queue = [{
            word: this.startWord,
            path: []
        }];
        
        const visited = new Set([this.startWord]);
        
        while (queue.length > 0) {
            const current = queue.shift();
            
            // Check if we reached the target
            if (current.word === this.targetWord) {
                this.solution = current.path;
                return current.path;
            }
            
            // Try all operations
            for (const operation of this.operations) {
                const tempState = new WordState(current.word);
                const newWord = tempState[operation]();
                
                if (!visited.has(newWord)) {
                    visited.add(newWord);
                    queue.push({
                        word: newWord,
                        path: [...current.path, operation]
                    });
                }
            }
        }
        
        // No solution found
        return null;
    }

    getSolution() {
        if (!this.solution) {
            this.solve();
        }
        return this.solution;
    }

    // Execute the solution step by step with delays
    async playSolution(gameManager, delayMs = 1500) {
        const solution = this.getSolution();
        
        if (!solution) {
            console.error('No solution found!');
            return;
        }
        
        console.log(`AI solving puzzle in ${solution.length} moves:`, solution);
        
        for (let i = 0; i < solution.length; i++) {
            const operation = solution[i];
            
            // Wait before executing the move
            await new Promise(resolve => setTimeout(resolve, delayMs));
            
            // Execute the operation
            gameManager.executeOperation(operation);
            
            console.log(`AI Move ${i + 1}/${solution.length}: ${operation} -> ${gameManager.wordState.getWord()}`);
        }
        
        return solution;
    }
}
