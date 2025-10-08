// ===============================
//  Khởi tạo bàn cờ
// ===============================
document.addEventListener('DOMContentLoaded', function() {
    const chessBoard = document.getElementById('chess-board');

    // Tạo các đường kẻ ngang
    for (let i = 0; i < 10; i++) {
        const line = document.createElement('div');
        line.className = 'horizontal-line';
        line.style.top = `${i * 60}px`;
        chessBoard.appendChild(line);
    }

    // Tạo các đường kẻ dọc
    for (let i = 0; i < 9; i++) {
        const line = document.createElement('div');
        line.className = 'vertical-line';
        line.style.left = `${i * 60}px`;
        chessBoard.appendChild(line);
    }

    // Tạo các điểm giao nhau
    for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 9; col++) {
            const intersection = document.createElement('div');
            intersection.className = 'intersection';
            intersection.style.left = `${col * 60 - 25}px`;
            intersection.style.top = `${row * 60 - 25}px`;
            intersection.dataset.row = row;
            intersection.dataset.col = col;
            chessBoard.appendChild(intersection);
        }
    }

    // Đặt quân cờ
    setupPieces();

    // Sự kiện nút
    document.getElementById('new-game').addEventListener('click', newGame);
    document.getElementById('undo').addEventListener('click', undoMove);
    document.getElementById('hint').addEventListener('click', showHint);
    document.getElementById('settings').addEventListener('click', showSettings);
});

// ===============================
//  Khởi tạo quân cờ
// ===============================
function setupPieces() {
    document.querySelectorAll('.piece').forEach(piece => piece.remove());

    // 🟦 Quân ĐEN (phía trên)
    setPiece(0, 0, '車', 'black');
    setPiece(1, 0, '馬', 'black');
    setPiece(2, 0, '相', 'black');
    setPiece(3, 0, '士', 'black');
    setPiece(4, 0, '將', 'black');
    setPiece(5, 0, '士', 'black');
    setPiece(6, 0, '相', 'black');
    setPiece(7, 0, '馬', 'black');
    setPiece(8, 0, '車', 'black');
    setPiece(1, 2, '炮', 'black');
    setPiece(7, 2, '炮', 'black');
    setPiece(0, 3, '卒', 'black');
    setPiece(2, 3, '卒', 'black');
    setPiece(4, 3, '卒', 'black');
    setPiece(6, 3, '卒', 'black');
    setPiece(8, 3, '卒', 'black');

    // 🟥 Quân ĐỎ (phía dưới)
    setPiece(0, 9, '俥', 'red');
    setPiece(1, 9, '傌', 'red');
    setPiece(2, 9, '象', 'red');
    setPiece(3, 9, '仕', 'red');
    setPiece(4, 9, '帥', 'red');
    setPiece(5, 9, '仕', 'red');
    setPiece(6, 9, '象', 'red');
    setPiece(7, 9, '傌', 'red');
    setPiece(8, 9, '俥', 'red');
    setPiece(1, 7, '炮', 'red');
    setPiece(7, 7, '炮', 'red');
    setPiece(0, 6, '兵', 'red');
    setPiece(2, 6, '兵', 'red');
    setPiece(4, 6, '兵', 'red');
    setPiece(6, 6, '兵', 'red');
    setPiece(8, 6, '兵', 'red');
}

function setPiece(col, row, type, color) {
    const inter = document.querySelector(`.intersection[data-col="${col}"][data-row="${row}"]`);
    if (inter) {
        const piece = document.createElement('div');
        piece.className = `piece ${color}`;
        piece.textContent = type;
        piece.dataset.col = col;
        piece.dataset.row = row;
        piece.dataset.type = type;
        piece.dataset.color = color;
        piece.addEventListener('click', selectPiece);
        inter.appendChild(piece);
    }
}

// ===============================
//  Logic chọn quân và di chuyển
// ===============================
let mode = 'pve'; // hoặc 'pvp'
let currentTurn = 'red';
let selectedPiece = null;
let moveHistory = [];
// Helper: kiểm tra sau khi thực hiện nước đi (di chuyển piece tới toCol,toRow, và nếu có target thì target sẽ bị xoá)
// thì có tạo ra tình trạng "2 Tướng đối diện" hay không.
// Trả về true nếu sẽ xảy ra "tướng đối diện" (tức là nước đi **bất hợp lệ**).
function willCauseGeneralsFaceAfterMove(piece, toCol, toRow, target) {
    // build virtual map: key = "col,row" -> { type, color }
    const map = {};

    document.querySelectorAll('.piece').forEach(p => {
        // nếu là quân đang di chuyển: bỏ qua (sẽ đặt lại ở toCol,toRow)
        if (p === piece) return;
        // nếu là target bị ăn: bỏ qua (bởi vì chúng ta mô phỏng là target sẽ bị xoá)
        if (target && p === target) return;

        const col = +p.dataset.col;
        const row = +p.dataset.row;
        map[`${col},${row}`] = { type: p.dataset.type, color: p.dataset.color };
    });

    // đặt quân di chuyển vào vị trí đích trong bản đồ ảo
    map[`${toCol},${toRow}`] = { type: piece.dataset.type, color: piece.dataset.color };

    // tìm vị trí 2 tướng
    let redGeneral = null, blackGeneral = null;
    for (const key in map) {
        const v = map[key];
        if (v.type === '帥') {
            const parts = key.split(',').map(Number);
            redGeneral = { col: parts[0], row: parts[1] };
        } else if (v.type === '將') {
            const parts = key.split(',').map(Number);
            blackGeneral = { col: parts[0], row: parts[1] };
        }
    }

    // nếu thiếu một trong hai tướng => không thể face-face (nếu ăn tướng thì hợp lệ -> game over)
    if (!redGeneral || !blackGeneral) return false;

    // nếu khác cột => không face-face
    if (redGeneral.col !== blackGeneral.col) return false;

    const col = redGeneral.col;
    const r1 = redGeneral.row, r2 = blackGeneral.row;
    for (let r = Math.min(r1, r2) + 1; r < Math.max(r1, r2); r++) {
        if (map[`${col},${r}`]) {
            // có quân chắn giữa -> không face
            return false;
        }
    }

    // không có quân chắn giữa -> face-face (bất hợp lệ)
    return true;
}

function selectPiece(event) {
    const piece = event.currentTarget;

    // Nếu đã có quân đang được chọn
    if (selectedPiece) {
        // click lại quân đang chọn => bỏ chọn
        if (selectedPiece === piece) {
            clearHighlights();
            piece.classList.remove('selected');
            selectedPiece = null;
            return;
        }

        // nếu click vào quân cùng màu => đổi quân chọn sang quân đó
        if (piece.dataset.color === selectedPiece.dataset.color) {
            clearHighlights();
            selectedPiece.classList.remove('selected');
            selectedPiece = piece;
            piece.classList.add('selected');
            showHighlights(piece);
            return;
        }

        // Click vào quân đối phương: định nghĩa nước đi từ selectedPiece -> piece
        const fromCol = +selectedPiece.dataset.col;
        const fromRow = +selectedPiece.dataset.row;
        const toCol = +piece.dataset.col;
        const toRow = +piece.dataset.row;

        // 1) Kiểm tra hợp lệ cơ bản (chưa xét hậu quả trên bàn)
        if (!isValidMove(selectedPiece, fromCol, fromRow, toCol, toRow)) {
            clearHighlights();
            selectedPiece = null;
            return;
        }

        // 2) Mô phỏng xem nước đi này có gây "Tướng đối diện" hay lỗi khác không
        const wouldFace = willCauseGeneralsFaceAfterMove(selectedPiece, toCol, toRow, piece);

        // Nếu mô phỏng cho thấy sẽ face-face và target không phải là TƯỚNG (ăn tướng hợp lệ)
        if (wouldFace && !(piece && (piece.dataset.type === '帥' || piece.dataset.type === '將'))) {
            alert('Nước đi bất hợp lệ — sẽ khiến hai Tướng đối diện.');
            clearHighlights();
            selectedPiece.classList.remove('selected');
            selectedPiece = null;
            return;
        }

        // 3) Commit: capture rồi di chuyển
        // -> khi gọi movePiece sau capture phải bật forceMove = true để tránh isValidMove kiểm tra lại dựa trên DOM đã bị thay đổi
        capturePiece(piece);
        movePiece(selectedPiece, toCol, toRow, true);

        clearHighlights();
    } else {
        // nếu chưa có quân đang chọn: chỉ cho chọn nếu là lượt của bên đó và quân không bị khóa
        if (piece.dataset.color === currentTurn) {
            selectedPiece = piece;
            piece.classList.add('selected');
            showHighlights(piece);
        }
    }
}


// ========================================
// XÓA toàn bộ các phiên bản cũ của 3 hàm dưới
// Sau đó dán nguyên bản này vào Home.js
// ========================================

// 🟦 Xóa tất cả highlight và sự kiện click tạm thời
function clearHighlights() {
    document.querySelectorAll('.intersection.highlight').forEach(inter => {
        inter.classList.remove('highlight', 'capture');
        if (inter.__moveHandler) {
            inter.removeEventListener('click', inter.__moveHandler);
            delete inter.__moveHandler;
        }
    });
}

// 🟥 Hiển thị nước đi hợp lệ và gán sự kiện click
function showHighlights(piece) {
    clearHighlights();

    const fromCol = +piece.dataset.col;
    const fromRow = +piece.dataset.row;

    for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 9; c++) {
            if (c === fromCol && r === fromRow) continue;
            if (isValidMove(piece, fromCol, fromRow, c, r)) {
                const inter = document.querySelector(`.intersection[data-col="${c}"][data-row="${r}"]`);
                if (!inter) continue;
                const target = getPieceAt(c, r);

                inter.classList.add('highlight');
                if (target) inter.classList.add('capture');

               const handler = function (ev) {
                    ev.stopPropagation();
                    console.log('🟩 Click move', piece.dataset.type, '→', c, r, 'target:', !!target);

                    // 1) Mô phỏng nước đi — cả trường hợp ăn và không ăn
                    const wouldFace = willCauseGeneralsFaceAfterMove(piece, c, r, target);

                    if (wouldFace) {
                        // Nếu ăn tướng (target là tướng) thì vẫn cho phép (vì ăn tướng = thắng), nên kiểm tra cụ thể:
                        if (target && (target.dataset.type === '帥' || target.dataset.type === '將')) {
                            // cho phép ăn tướng => game over sẽ xảy ra sau khi capture
                        } else {
                            // không cho phép: thông báo và dừng
                            alert('Nước đi bất hợp lệ — sẽ khiến hai Tướng đối diện (không hợp lệ).');
                            clearHighlights();
                            return;
                        }
                    }

                    // 2) Commit: nếu target tồn tại thì thực hiện capture rồi di chuyển (ép di chuyển để tránh checking dựa trên DOM đã thay đổi)
                    if (target && target.dataset.color !== piece.dataset.color) {
                        capturePiece(target);
                        movePiece(piece, c, r, true); // forceMove = true để bỏ qua kiểm tra dựa trên DOM hiện tại (vì ta đã kiểm tra ở trên)
                    } else {
                        movePiece(piece, c, r, false);
                    }

                    clearHighlights();
                };

                inter.__moveHandler = handler;
                inter.addEventListener('click', handler);
            }
        }
    }
}

// 🟨 Di chuyển quân (có animation)
function movePiece(piece, toCol, toRow, forceMove = false) {
    const fromCol = +piece.dataset.col;
    const fromRow = +piece.dataset.row;

    // ✅ Kiểm tra hợp lệ trước khi di chuyển
    if (!isValidMove(piece, fromCol, fromRow, toCol, toRow, forceMove)) {
        console.log('movePiece aborted: invalid move', piece, fromCol, fromRow, toCol, toRow);
        return;
    }

    moveHistory.push({
        piece: piece.dataset.type,
        color: piece.dataset.color,
        from: { col: fromCol, row: fromRow },
        to: { col: toCol, row: toRow }
    });

    const inter = document.querySelector(`.intersection[data-col="${toCol}"][data-row="${toRow}"]`);
    if (!inter) return;

    // Cập nhật DOM
    piece.dataset.col = toCol;
    piece.dataset.row = toRow;
    inter.appendChild(piece);

    piece.classList.remove('selected');
    selectedPiece = null;

    // 🔄 Đổi lượt (ăn vẫn đổi)
    currentTurn = currentTurn === 'red' ? 'black' : 'red';
    updateTurnDisplay();

    addToHistory(piece.dataset.color, piece.textContent, fromCol, fromRow, toCol, toRow);
    console.log('✅ Move complete:', piece.dataset.type, fromCol, fromRow, '→', toCol, toRow, 'force?', forceMove);

    // ✅ Nếu đang chơi chế độ PVE và máy đến lượt → cho máy đi
    if (mode === 'pve' && currentTurn === 'black') {
        setTimeout(aiMove, 500);
        console.log('✅ AI Move complete:' );
    }
}




function capturePiece(piece) {
    const color = piece.dataset.color;
    const list = color === 'red' ? document.getElementById('captured-black') : document.getElementById('captured-red');
    const captured = document.createElement('div');
    captured.className = `captured-piece ${color}`;
    captured.textContent = piece.textContent;
    list.appendChild(captured);
    piece.remove();
}

// ===============================
//  Kiểm tra nước đi hợp lệ
// ===============================
function getPieceAt(col, row) {
    return Array.from(document.querySelectorAll('.piece'))
        .find(p => +p.dataset.col === col && +p.dataset.row === row) || null;
}

// --- Các quân ---
function isValidMove(piece, fromCol, fromRow, toCol, toRow, ignoreRules = false) {
    // Nếu forceMove = true, có thể truyền ignoreRules = true để bỏ qua kiểm tra hợp lệ
    if (ignoreRules) return true;

    const t = piece.dataset.type;
    const c = piece.dataset.color;
    const target = getPieceAt(toCol, toRow);
    if (target && target.dataset.color === c) return false;

    if (t === '車' || t === '俥') return isValidChariotMove(fromCol, fromRow, toCol, toRow);
    if (t === '馬' || t === '傌') return isValidHorseMove(fromCol, fromRow, toCol, toRow);
    if (t === '象' || t === '相') return isValidElephantMove(fromCol, fromRow, toCol, toRow, c);
    if (t === '仕' || t === '士') return isValidAdvisorMove(fromCol, fromRow, toCol, toRow, c);
    if (t === '帥' || t === '將') return isValidGeneralMove(fromCol, fromRow, toCol, toRow, c);
    if (t === '炮') return isValidCannonMove(fromCol, fromRow, toCol, toRow, target);
    if (t === '兵' || t === '卒') return isValidSoldierMove(fromCol, fromRow, toCol, toRow, c);
    return false;
}

function isValidCannonMove(fromCol, fromRow, toCol, toRow, target) {
    // chỉ được đi ngang hoặc dọc
    if (fromCol !== toCol && fromRow !== toRow) return false;
    let count = 0;

    // Đếm số quân chắn giữa
    if (fromCol === toCol) {
        for (let r = Math.min(fromRow, toRow) + 1; r < Math.max(fromRow, toRow); r++) {
            if (getPieceAt(fromCol, r)) count++;
        }
    } else {
        for (let c = Math.min(fromCol, toCol) + 1; c < Math.max(fromCol, toCol); c++) {
            if (getPieceAt(c, fromRow)) count++;
        }
    }

    // Nếu không có quân ở đích → đi thường, không được có vật cản
    if (!target) return count === 0;

    // Nếu có quân ở đích → ăn quân, phải có đúng 1 quân chắn giữa
    return count === 1;
}

function isValidChariotMove(fromCol, fromRow, toCol, toRow) {
    if (fromCol !== toCol && fromRow !== toRow) return false;
    if (fromCol === toCol) {
        for (let r = Math.min(fromRow, toRow) + 1; r < Math.max(fromRow, toRow); r++)
            if (getPieceAt(fromCol, r)) return false;
    } else {
        for (let c = Math.min(fromCol, toCol) + 1; c < Math.max(fromCol, toCol); c++)
            if (getPieceAt(c, fromRow)) return false;
    }
    return true;
}

function isValidHorseMove(fromCol, fromRow, toCol, toRow) {
    const dC = Math.abs(toCol - fromCol);
    const dR = Math.abs(toRow - fromRow);
    if (!((dC === 2 && dR === 1) || (dC === 1 && dR === 2))) return false;
    if (dC === 2) return !getPieceAt(fromCol + (toCol - fromCol) / 2, fromRow);
    else return !getPieceAt(fromCol, fromRow + (toRow - fromRow) / 2);
}
function isValidElephantMove(fromCol, fromRow, toCol, toRow, color) {
    // Tượng đi chéo 2 ô, không được qua sông, và không bị chặn ở điểm giữa
    if (Math.abs(toCol - fromCol) !== 2 || Math.abs(toRow - fromRow) !== 2) return false;

    // Không được qua sông:
    // - Red (đặt dưới) phải nằm ở nửa dưới (rows 5..9)
    // - Black (đặt trên) phải nằm ở nửa trên (rows 0..4)
    if (color === 'red' && toRow < 5) return false;
    if (color === 'black' && toRow > 4) return false;

    const midCol = (fromCol + toCol) / 2;
    const midRow = (fromRow + toRow) / 2;
    return !getPieceAt(midCol, midRow);
}

function isValidAdvisorMove(fromCol, fromRow, toCol, toRow, color) {
    // Sĩ đi chéo 1 ô và phải ở trong cung (cols 3..5)
    if (Math.abs(toCol - fromCol) !== 1 || Math.abs(toRow - fromRow) !== 1) return false;
    if (toCol < 3 || toCol > 5) return false;

    // Cung: Black (top) rows 0..2, Red (bottom) rows 7..9
    if (color === 'red' && (toRow < 7 || toRow > 9)) return false;
    if (color === 'black' && (toRow < 0 || toRow > 2)) return false;

    return true;
}

function isValidGeneralMove(fromCol, fromRow, toCol, toRow, color) {
    // Tướng đi 1 ô (ngang hoặc dọc) và phải ở trong cung (cols 3..5)
    const dC = Math.abs(toCol - fromCol), dR = Math.abs(toRow - fromRow);
    if (!((dC === 1 && dR === 0) || (dC === 0 && dR === 1))) return false;
    if (toCol < 3 || toCol > 5) return false;

    // Cung: Black (top) rows 0..2, Red (bottom) rows 7..9
    if (color === 'red' && (toRow < 7 || toRow > 9)) return false;
    if (color === 'black' && (toRow < 0 || toRow > 2)) return false;

    return true;
}

function isValidSoldierMove(fromCol, fromRow, toCol, toRow, color) {
    // Tốt:
    // - Chưa qua sông: chỉ được đi 1 bước tiến (Red: row-1, Black: row+1)
    // - Sau khi qua sông: được tiến 1 bước hoặc rẽ ngang 1 ô (không lùi)
    const dC = Math.abs(toCol - fromCol);
    const dR = toRow - fromRow; // dR >0 = xuống, dR <0 = lên

    if (color === 'red') {
        // Red ở nửa dưới, tiến lên (row giảm)
        if (fromRow > 4) {
            // chưa qua sông (rows 5..9)
            return dC === 0 && dR === -1;
        } else {
            // đã qua sông (rows 0..4)
            return (dC === 0 && dR === -1) || (dC === 1 && dR === 0);
        }
    } else {
        // Black ở nửa trên, tiến xuống (row tăng)
        if (fromRow < 5) {
            // chưa qua sông (rows 0..4)
            return dC === 0 && dR === 1;
        } else {
            // đã qua sông (rows 5..9)
            return (dC === 0 && dR === 1) || (dC === 1 && dR === 0);
        }
    }
}


// ===============================
//  Giao diện
// ===============================
function updateTurnDisplay() {
    const playerTurn = document.querySelector('.player-turn');
    const playerName = document.querySelector('.player-name');
    if (currentTurn === 'red') {
        playerTurn.className = 'player-turn red-turn';
        playerName.textContent = 'BÊN ĐỎ';
    } else {
        playerTurn.className = 'player-turn black-turn';
        playerName.textContent = 'BÊN ĐEN';
    }
}

function addToHistory(color, piece, fromCol, fromRow, toCol, toRow) {
    const list = document.getElementById('history-list');
    const item = document.createElement('li');
    item.className = 'history-item';
    item.textContent = `${color === 'red' ? 'ĐỎ' : 'ĐEN'}: ${piece} (${fromCol},${fromRow}) → (${toCol},${toRow})`;
    list.appendChild(item);
    list.scrollTop = list.scrollHeight;
}

// ===============================
//  Nút chức năng
// ===============================
function newGame() {
    if (confirm('Bạn có chắc chắn muốn bắt đầu ván mới?')) {
        // ✅ Xóa toàn bộ quân cũ
        document.querySelectorAll('.piece').forEach(p => p.remove());

        // ✅ Xóa highlight & lựa chọn
        document.querySelectorAll('.highlight, .selected').forEach(e => 
            e.classList.remove('highlight', 'selected')
        );

        // ✅ Reset biến trạng thái
        selectedPiece = null;
        moveHistory = [];
        currentPlayer = 'red';
        currentTurn = 'red';
        selectedPiece = null;
        validMoves = [];

        capturedPieces = { red: [], black: [] };
        document.getElementById('captured-red').innerHTML = ' <div class="captured-title" style="font-size: 0.9rem; color: #ff9999;">Đỏ bắt được:</div>';
        document.getElementById('captured-black').innerHTML = '<div class="captured-title" style="font-size: 0.9rem; color: #cccccc;">Đen bắt được:</div>';

       
        // ✅ Gọi lại hàm đặt quân ban đầu
        setupPieces();

        // ✅ Cập nhật giao diện lượt chơi
        const turnPanel = document.querySelector('.player-turn');
        if (turnPanel) {
            turnPanel.className = 'player-turn red-turn';
        }

        const namePanel = document.querySelector('.player-name');
        if (namePanel) {
            namePanel.textContent = 'BÊN ĐỎ';
        }

        // ✅ Reset lịch sử
        const historyList = document.getElementById('history-list');
        if (historyList) {
            historyList.innerHTML = '<li class="history-item">Bắt đầu ván cờ</li>';
        }

        console.log('Ván mới đã bắt đầu');
    }
}


function undoMove() {
    alert('Tính năng này đang được phát triển!');
}

function showHint() {
    alert('Gợi ý: Hãy phát triển quân và bảo vệ Tướng của bạn!');
}

function showSettings() {
    alert('Cài đặt trò chơi đang được phát triển!');
}
// ===============================
//  AI, Minimax vs 
// ===============================


function aiMove() {
    const blackPieces = document.querySelectorAll('.piece.black');
    let allMoves = [];

    blackPieces.forEach(piece => {
        const col = parseInt(piece.dataset.col);
        const row = parseInt(piece.dataset.row);
        const moves = getValidMoves(piece, col, row);
        if (moves.length > 0) {
            allMoves.push({ piece, moves });
        }
    });

    if (allMoves.length === 0) {
        alert('Máy hết nước đi! Bạn thắng!');
        return;
    }

    // Chọn ngẫu nhiên 1 quân + 1 nước đi
    const choice = allMoves[Math.floor(Math.random() * allMoves.length)];
    const move = choice.moves[Math.floor(Math.random() * choice.moves.length)];

    // Di chuyển quân đó
    movePiece(choice.piece, move.col, move.row);

    // Chuyển lượt lại cho người
    currentTurn = 'red';
}
// Trả về danh sách tất cả các nước đi hợp lệ của một quân cờ
function getValidMoves(piece) {
    const fromCol = +piece.dataset.col;
    const fromRow = +piece.dataset.row;
    const moves = [];

    for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 9; c++) {
            if (c === fromCol && r === fromRow) continue; // bỏ qua chính ô của quân
            const target = getPieceAt(c, r);
            if (target && target.dataset.color === piece.dataset.color) continue; // không ăn cùng màu

            if (isValidMove(piece, fromCol, fromRow, c, r)) {
                // kiểm tra tướng đối diện
                const wouldFace = willCauseGeneralsFaceAfterMove(piece, c, r, target);
                if (!wouldFace || (target && (target.dataset.type === '帥' || target.dataset.type === '將'))) {
                    moves.push({ col: c, row: r, capture: !!target });
                }
            }
        }
    }

    return moves; // [{col, row, capture}, ...]
}

