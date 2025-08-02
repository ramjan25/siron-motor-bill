document.addEventListener('DOMContentLoaded', function () {
    const addRowBtn = document.getElementById('addRowBtn');
    const tableBody = document.getElementById('table-body');
    const generatePdfBtn = document.getElementById('generatePDF');
    const discountInput = document.getElementById('discount');
    const paperSizeSelect = document.getElementById('paperSize');
    const printColorInput = document.getElementById('printColor');

    let serialNo = 2;

    function updateRowAmount(row) {
        const rate = parseFloat(row.querySelector('.rate input').value) || 0;
        const qty = parseFloat(row.querySelector('.qty input').value) || 0;
        const amountCell = row.querySelector('.amount');
        const amount = rate * qty;
        amountCell.textContent = amount.toFixed(2);
        updateTotals();
    }

    function addEventListenersToRow(row) {
        const inputs = row.querySelectorAll('.rate input, .qty input');
        inputs.forEach(input => {
            input.addEventListener('input', () => updateRowAmount(row));
        });
    }

    addRowBtn.addEventListener('click', () => {
        const newRow = tableBody.insertRow();
        newRow.innerHTML = `
            <td class="s-no">${serialNo}</td>
            <td class="particulars"><input type="text" placeholder="Enter item description"></td>
            <td class="rate"><input type="number" placeholder="0"></td>
            <td class="qty"><input type="number" placeholder="0"></td>
            <td class="amount">0.00</td>
        `;
        addEventListenersToRow(newRow);
        serialNo++;
    });

    function updateTotals() {
        let subtotal = 0;
        const amountCells = document.querySelectorAll('#items-table .amount');
        amountCells.forEach(cell => {
            subtotal += parseFloat(cell.textContent) || 0;
        });

        const discount = parseFloat(discountInput.value) || 0;
        const grandTotal = subtotal - discount;

        document.getElementById('subtotal').textContent = subtotal.toFixed(2);
        document.getElementById('grandTotal').textContent = grandTotal.toFixed(2);
        document.getElementById('totalInWords').textContent = numberToWords(grandTotal);
    }

    discountInput.addEventListener('input', updateTotals);

    generatePdfBtn.addEventListener('click', () => {
        // --- PREPARE FOR PDF GENERATION ---

        // 1. Get config values before altering the DOM
        const paperSize = paperSizeSelect.value;
        const printColor = printColorInput.value;

        // 2. Hide UI controls
        const elementsToHide = document.querySelectorAll('#addRowBtn, .pdf-options, #generatePDF');
        elementsToHide.forEach(el => el.classList.add('hide-for-pdf'));

        // 3. Replace inputs with their text values
        const inputsToReplace = document.querySelectorAll('input[type="text"], input[type="number"], input[type="date"]');
        inputsToReplace.forEach(input => {
            const value = input.value;
            const textNode = document.createElement('span');
            textNode.className = 'temp-for-pdf';
            textNode.textContent = value;
            input.parentElement.insertBefore(textNode, input);
            input.style.display = 'none';
        });

        // 4. Apply print color to the container for html2canvas
        const invoiceContainer = document.querySelector('.invoice-container');
        const originalColor = invoiceContainer.style.color;
        invoiceContainer.style.color = printColor;

        // --- GENERATE PDF ---

        html2canvas(invoiceContainer, { scale: 2 }).then(canvas => {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: paperSize });
            const imgData = canvas.toDataURL('image/png');
            const imgProps = doc.getImageProperties(imgData);
            const pdfWidth = doc.internal.pageSize.getWidth();
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
            doc.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            doc.save('invoice.pdf');

            // --- RESTORE PAGE STATE ---

            // 1. Restore UI controls
            elementsToHide.forEach(el => el.classList.remove('hide-for-pdf'));

            // 2. Restore inputs
            inputsToReplace.forEach(input => {
                input.style.display = '';
            });
            const tempElements = document.querySelectorAll('.temp-for-pdf');
            tempElements.forEach(el => el.remove());

            // 3. Restore original text color
            invoiceContainer.style.color = originalColor;
        });
    });

    // Add event listeners to initial row
    const initialRow = document.querySelector('#items-table tbody tr');
    addEventListenersToRow(initialRow);

    // Function to convert number to words (simplified)
    function numberToWords(num) {
        const a = ['', 'one ', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine ', 'ten ', 'eleven ', 'twelve ', 'thirteen ', 'fourteen ', 'fifteen ', 'sixteen ', 'seventeen ', 'eighteen ', 'nineteen '];
        const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

        if ((num = num.toString()).length > 9) return 'overflow';
        const n = ('000000000' + num).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
        if (!n) return;
        let str = '';
        str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'crore ' : '';
        str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'lakh ' : '';
        str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'thousand ' : '';
        str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'hundred ' : '';
        str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + 'only ' : '';
        return str.trim().toUpperCase();
    }
});