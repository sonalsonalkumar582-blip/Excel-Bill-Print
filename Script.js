// Set Today's Date by default
document.getElementById('invoiceDate').value = new Date().toISOString().substring(0, 10);
document.getElementById('invoiceNum').innerText = Math.floor(1000 + Math.random() * 9000);

// Add new row in Excel table
function addRow() {
    const table = document.getElementById("invoiceTable").getElementsByTagName('tbody')[0];
    const rowCount = table.rows.length;
    const row = table.insertRow(rowCount);

    row.innerHTML = `
        <td>${rowCount + 1}</td>
        <td><input type="text" class="table-input desc" placeholder="Item Name"></td>
        <td><input type="number" class="table-input qty" placeholder="Qty" oninput="calculateRow(this)"></td>
        <td><input type="number" class="table-input rate" placeholder="Rate" oninput="calculateRow(this)"></td>
        <td><input type="number" class="table-input amount" value="0" oninput="calculateFinalTotal()" placeholder="0.00"></td>
        <td class="delete-btn"><button onclick="deleteRow(this)" style="background:#d9534f; color:white; padding:2px 8px; border:none; cursor:pointer;">X</button></td>
    `;
}

// Delete row and update numbers
function deleteRow(btn) {
    const row = btn.parentNode.parentNode;
    row.parentNode.removeChild(row);
    updateSerialNumbers();
    calculateFinalTotal();
}

function updateSerialNumbers() {
    const rows = document.getElementById("invoiceTable").getElementsByTagName('tbody')[0].rows;
    for (let i = 0; i < rows.length; i++) {
        rows[i].cells[0].innerText = i + 1;
    }
}

// Calculate Row Amount
function calculateRow(input) {
    const row = input.parentNode.parentNode;
    const qtyInput = row.querySelector('.qty');
    const rateInput = row.querySelector('.rate');
    const amountInput = row.querySelector('.amount');

    const qty = parseFloat(qtyInput.value);
    const rate = parseFloat(rateInput.value);

    if (!isNaN(qty) && !isNaN(rate)) {
        const amount = qty * rate;
        amountInput.value = amount.toFixed(2);
        amountInput.readOnly = true;
        amountInput.style.backgroundColor = "#f1f1f1";
    } else {
        amountInput.readOnly = false;
        amountInput.style.backgroundColor = "transparent";
    }
    
    calculateFinalTotal();
}

// Calculate Final Summary
function calculateFinalTotal() {
    const amounts = document.querySelectorAll('.amount');
    let subTotal = 0;
    
    amounts.forEach(amt => {
        subTotal += parseFloat(amt.value) || 0;
    });

    const advance = parseFloat(document.getElementById('advancePaid').value) || 0;
    const totalPayable = subTotal - advance;

    document.getElementById('subTotal').innerText = subTotal.toFixed(2);
    document.getElementById('totalPayable').innerText = totalPayable.toFixed(2);

    document.getElementById('amountInWords').innerText = numberToWords(Math.max(0, totalPayable)) + " Rupees Only";
}

// Convert Number to Words
function numberToWords(num) {
    num = Math.floor(num);
    if (num === 0) return 'Zero';
    const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    function g(n) {
        if (n < 20) return a[n];
        let digit = n % 10;
        return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
    }
    function h(n) {
        if (n === 0) return '';
        if (n < 100) return g(n);
        return a[Math.floor(n / 100)] + ' Hundred ' + g(n % 100);
    }
    let str = '';
    if (num >= 10000000) { str += h(Math.floor(num / 10000000)) + ' Crore '; num %= 10000000; }
    if (num >= 100000) { str += h(Math.floor(num / 100000)) + ' Lakh '; num %= 100000; }
    if (num >= 1000) { str += h(Math.floor(num / 1000)) + ' Thousand '; num %= 1000; }
    str += h(num);
    return str.trim();
}

// SAVE FULL INVOICE WITH ITEMS
function saveInvoice() {
    const compName = document.getElementById('companyName').value;
    const date = document.getElementById('invoiceDate').value;
    const invNo = document.getElementById('invoiceNum').innerText;
    const total = document.getElementById('subTotal').innerText;
    const adv = document.getElementById('advancePaid').value;
    const payable = document.getElementById('totalPayable').innerText;

    // Saare items ko collect karne ke liye array
    const items = [];
    const rows = document.getElementById("invoiceTable").getElementsByTagName('tbody')[0].rows;
    
    for (let i = 0; i < rows.length; i++) {
        items.push({
            desc: rows[i].querySelector('.desc').value,
            qty: rows[i].querySelector('.qty').value,
            rate: rows[i].querySelector('.rate').value,
            amount: rows[i].querySelector('.amount').value
        });
    }

    // Pura bill object banaya
    const invoiceData = { compName, date, invNo, total, adv, payable, items };
    
    // Encrypt Data
    const encryptedData = btoa(unescape(encodeURIComponent(JSON.stringify(invoiceData))));

    let history = JSON.parse(localStorage.getItem('invoiceHistory')) || [];
    history.push(encryptedData);
    localStorage.setItem('invoiceHistory', JSON.stringify(history));

    alert("Pura Bill securely History me save ho gaya hai!");
    loadHistory();
}

// Admin Panel Toggle
function toggleAdminPanel() {
    const panel = document.getElementById('adminPanel');
    if (panel.style.display === 'block') {
        panel.style.display = 'none';
    } else {
        const password = prompt("Enter Admin Password:");
        if (password === "admin123") {
            panel.style.display = 'block';
            loadHistory();
        } else {
            alert("Access Denied!");
        }
    }
}

// Load History and Create Re-print Buttons
function loadHistory() {
    const tbody = document.getElementById('historyTable').getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';
    let history = JSON.parse(localStorage.getItem('invoiceHistory')) || [];

    history.forEach((encryptedRow, index) => {
        const decryptedData = JSON.parse(decodeURIComponent(escape(atob(encryptedRow))));
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${decryptedData.date}</td>
            <td>${decryptedData.invNo}</td>
            <td>${decryptedData.compName}</td>
            <td>${decryptedData.total}</td>
            <td>${decryptedData.adv}</td>
            <td>${decryptedData.payable}</td>
            <td><button onclick="viewAndPrintBill(${index})" style="background:#3498db; color:white; border:none; padding:5px 10px; cursor:pointer; border-radius:3px;">View / Re-Print</button></td>
        `;
    });
}

// RE-LOAD OLD BILL BACK TO EXCEL SHEET FOR PRINTING
function viewAndPrintBill(index) {
    let history = JSON.parse(localStorage.getItem('invoiceHistory')) || [];
    if (!history[index]) return;

    const billData = JSON.parse(decodeURIComponent(escape(atob(history[index]))));

    // Fill Top Headers
    document.getElementById('companyName').value = billData.compName;
    document.getElementById('invoiceDate').value = billData.date;
    document.getElementById('invoiceNum').innerText = billData.invNo;

    // Clear and Refill Table Rows
    const tbody = document.getElementById("invoiceTable").getElementsByTagName('tbody')[0];
    tbody.innerHTML = '';

    billData.items.forEach((item, i) => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${i + 1}</td>
            <td><input type="text" class="table-input desc" value="${item.desc}"></td>
            <td><input type="number" class="table-input qty" value="${item.qty}" oninput="calculateRow(this)"></td>
            <td><input type="number" class="table-input rate" value="${item.rate}" oninput="calculateRow(this)"></td>
            <td><input type="number" class="table-input amount" value="${item.amount}" oninput="calculateFinalTotal()"></td>
            <td class="delete-btn"><button onclick="deleteRow(this)" style="background:#d9534f; color:white; padding:2px 8px; border:none; cursor:pointer;">X</button></td>
        `;
        // Lock amount box if qty and rate exist
        if(item.qty && item.rate) {
            const amtInput = row.querySelector('.amount');
            amtInput.readOnly = true;
            amtInput.style.backgroundColor = "#f1f1f1";
        }
    });

    // Fill Summary
    document.getElementById('advancePaid').value = billData.adv;
    calculateFinalTotal();

    // Scroll up to show the bill
    window.scrollTo({ top: 0, behavior: 'smooth' });
    alert("Purana bill screen par load ho gaya hai! Ab aap 'Print / Download PDF' button daba kar download kar sakte hain.");
}