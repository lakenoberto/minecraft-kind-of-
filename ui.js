export class InventoryUI {
    constructor() {
        this.isOpen = false;
        this.initUI();
        this.registerEvents();
    }

    initUI() {
        this.menu = document.createElement('div');
        this.menu.id = 'inventory-menu';
        
        Object.assign(this.menu.style, {
            position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
            width: '400px', height: '380px', backgroundColor: 'rgba(20, 20, 20, 0.9)',
            border: '3px solid #000000', boxShadow: '0 0 20px rgba(0,0,0,0.8)',
            borderRadius: '4px', display: 'none', flexDirection: 'column',
            fontFamily: 'monospace', color: '#ffffff', padding: '15px', zIndex: '100'
        });

        const title = document.createElement('div');
        title.innerText = "ENGINE MENU";
        title.style.borderBottom = '2px solid #333333';
        title.style.paddingBottom = '8px';
        title.style.marginBottom = '15px';
        title.style.textAlign = 'center';
        title.style.fontSize = '18px';
        title.style.fontWeight = 'bold';
        this.menu.appendChild(title);

        // --- NEW: THE SURVIVAL / CREATIVE TOGGLE BUTTON ---
        this.modeButton = document.createElement('button');
        this.modeButton.innerText = "Current Mode: CREATIVE";
        Object.assign(this.modeButton.style, {
            backgroundColor: '#4A90E2', color: 'white', border: '2px solid #000',
            padding: '10px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer',
            marginBottom: '15px', fontFamily: 'monospace', borderRadius: '4px'
        });
        
        let currentMode = 'creative';
        this.modeButton.addEventListener('click', () => {
            currentMode = currentMode === 'creative' ? 'survival' : 'creative';
            this.modeButton.innerText = `Current Mode: ${currentMode.toUpperCase()}`;
            this.modeButton.style.backgroundColor = currentMode === 'creative' ? '#4A90E2' : '#D0021B';
            
            // Send a signal to the physics engine to switch gravity/HUD
            window.dispatchEvent(new CustomEvent('setGameMode', { detail: currentMode }));
        });
        this.menu.appendChild(this.modeButton);

        const gridTitle = document.createElement('div');
        gridTitle.innerText = "SELECT BLOCK:";
        gridTitle.style.marginBottom = '10px';
        this.menu.appendChild(gridTitle);

        const grid = document.createElement('div');
        Object.assign(grid.style, {
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', flexGrow: '1'
        });

        const blocks = [
            { name: 'Grass', color: '#557a46' },
            { name: 'Stone', color: '#707070' },
            { name: 'Bedrock', color: '#3A3A3A' }
        ];

        blocks.forEach(block => {
            const slot = document.createElement('div');
            Object.assign(slot.style, {
                border: '2px solid #444444', backgroundColor: 'rgba(50, 50, 50, 0.5)',
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', cursor: 'pointer', padding: '5px'
            });

            const swatch = document.createElement('div');
            Object.assign(swatch.style, {
                width: '32px', height: '32px', backgroundColor: block.color,
                border: '1px solid #000000', marginBottom: '5px'
            });

            const label = document.createElement('div');
            label.innerText = block.name;
            label.style.fontSize = '11px';

            slot.appendChild(swatch);
            slot.appendChild(label);
            
            slot.addEventListener('mouseenter', () => slot.style.borderColor = '#ffffff');
            slot.addEventListener('mouseleave', () => slot.style.borderColor = '#444444');
            slot.addEventListener('click', () => {
                // Signal world manager to change blocks
                window.dispatchEvent(new CustomEvent('setBlockType', { detail: block.name }));
                this.toggleMenu(); 
            });

            grid.appendChild(slot);
        });

        this.menu.appendChild(grid);
        document.body.appendChild(this.menu);
    }

    registerEvents() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'KeyE') {
                e.preventDefault();
                this.toggleMenu();
            }
        });
    }

    toggleMenu() {
        this.isOpen = !this.isOpen;
        if (this.isOpen) {
            this.menu.style.display = 'flex';
            document.exitPointerLock(); 
        } else {
            this.menu.style.display = 'none';
            document.querySelector('canvas').click();
        }
    }
}