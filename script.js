document.addEventListener('DOMContentLoaded', function () {

    // Función para procesar texto CSV a un arreglo de objetos
    function parseCSV(text) {
        const lines = text.trim().split('\n');
        const headers = lines[0].split(',').map(header => header.trim());
        const rows = lines.slice(1).map(line => {
            const values = line.split(',').map(value => value.trim());
            let rowObject = {};
            headers.forEach((header, index) => {
                const value = values[index];
                // Convertir a número si es un valor numérico, si no, dejar como texto
                rowObject[header] = !isNaN(parseFloat(value)) && isFinite(value) ? parseFloat(value) : value;
            });
            return rowObject;
        });
        return rows;
    }

    // Cargar los dos archivos CSV al mismo tiempo
    Promise.all([
        fetch('inventario_papeleria.csv').then(response => response.text()),
        fetch('ventas_papeleria.csv').then(response => response.text())
    ]).then(([inventoryCSV, salesCSV]) => {
        const inventoryData = parseCSV(inventoryCSV);
        const salesData = parseCSV(salesCSV);

        // Una vez cargados los datos, generamos todas las gráficas
        generateCharts(inventoryData, salesData);

    }).catch(error => console.error("Error al cargar los archivos CSV:", error));


    function generateCharts(inventoryData, salesData) {
        // 1. Sales Trend
        const salesByDay = salesData.reduce((acc, sale) => {
            acc[sale.fecha] = (acc[sale.fecha] || 0) + sale.total;
            return acc;
        }, {});
        const salesTrendCtx = document.getElementById('salesTrendChart').getContext('2d');
        new Chart(salesTrendCtx, {
            type: 'line',
            data: {
                labels: Object.keys(salesByDay),
                datasets: [{
                    label: 'Ventas Diarias',
                    data: Object.values(salesByDay),
                    borderColor: 'rgba(75, 192, 192, 1)',
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    fill: true,
                }]
            }
        });

        // 2. Category Performance
        const salesByCategory = salesData.reduce((acc, sale) => {
            acc[sale.categoria] = (acc[sale.categoria] || 0) + sale.total;
            return acc;
        }, {});
        const categoryPerformanceCtx = document.getElementById('categoryPerformanceChart').getContext('2d');
        new Chart(categoryPerformanceCtx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(salesByCategory),
                datasets: [{
                    data: Object.values(salesByCategory),
                    backgroundColor: [
                        'rgba(255, 99, 132, 0.7)',
                        'rgba(54, 162, 235, 0.7)',
                        'rgba(255, 206, 86, 0.7)',
                        'rgba(75, 192, 192, 0.7)',
                        'rgba(153, 102, 255, 0.7)',
                        'rgba(255, 159, 64, 0.7)'
                    ],
                }]
            }
        });

        // 3. Profit Margin
        const profitMargins = inventoryData.map(item => {
            const margin = ((item.precio_venta - item.precio_compra) / item.precio_venta) * 100;
            return { product: item.producto, margin: margin.toFixed(2) };
        }).sort((a, b) => b.margin - a.margin);
        const profitMarginCtx = document.getElementById('profitMarginChart').getContext('2d');
        new Chart(profitMarginCtx, {
            type: 'bar',
            data: {
                labels: profitMargins.map(p => p.product),
                datasets: [{
                    label: 'Margen de Ganancia (%)',
                    data: profitMargins.map(p => p.margin),
                    backgroundColor: 'rgba(153, 102, 255, 0.7)',
                }]
            },
            options: {
                indexAxis: 'y',
            }
        });

        // 4. Employee Performance
        const salesByEmployee = salesData.reduce((acc, sale) => {
            if (!acc[sale.vendedor]) {
                acc[sale.vendedor] = { total: 0, paymentMethods: {} };
            }
            acc[sale.vendedor].total += sale.total;
            acc[sale.vendedor].paymentMethods[sale.metodo_pago] = (acc[sale.vendedor].paymentMethods[sale.metodo_pago] || 0) + sale.total;
            return acc;
        }, {});
        const employeePerformanceCtx = document.getElementById('employeePerformanceChart').getContext('2d');
        new Chart(employeePerformanceCtx, {
            type: 'bar',
            data: {
                labels: Object.keys(salesByEmployee),
                datasets: [{
                    label: 'Ventas Totales',
                    data: Object.values(salesByEmployee).map(e => e.total),
                    backgroundColor: 'rgba(54, 162, 235, 0.7)',
                }]
            }
        });

        // 5. Inventory Alerts
        const lowStockItems = inventoryData.filter(item => item.stock_actual < item.stock_minimo);
        const tableBody = document.getElementById('inventoryAlertsTable').getElementsByTagName('tbody')[0];
        lowStockItems.forEach(item => {
            let row = tableBody.insertRow();
            row.insertCell().textContent = item.producto;
            row.insertCell().textContent = item.categoria;
            row.insertCell().textContent = item.stock_actual;
            row.insertCell().textContent = item.stock_minimo;
            row.insertCell().textContent = item.proveedor;
        });
    }
});