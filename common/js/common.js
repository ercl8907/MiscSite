var APICalled = false;
var APIBaseURLList = [];
var APIEndPoints = [];
var JsonDataReceieved = [];
var AccountType = [];

async function initialLoad(){
    APIBaseURLList.push("https://api.fiscaldata.treasury.gov/services/api/fiscal_service");

    APIEndPoints.push([]);
    APIEndPoints[0].push("/v1/accounting/dts/operating_cash_balance");
    APIEndPoints[0].push("/v1/accounting/dts/deposits_withdrawals_operating_cash");
    APIEndPoints[0].push("/v1/accounting/dts/public_debt_transactions");
    APIEndPoints[0].push("/v1/accounting/dts/adjustment_public_debt_transactions_cash_basis");
    APIEndPoints[0].push("/v1/accounting/dts/debt_subject_to_limit");
    APIEndPoints[0].push("/v1/accounting/dts/inter_agency_tax_transfers");
    APIEndPoints[0].push("/v1/accounting/dts/income_tax_refunds_issued");
    APIEndPoints[0].push("/v1/accounting/dts/federal_tax_deposits");
    APIEndPoints[0].push("/v1/accounting/dts/short_term_cash_investments");

    const today = new Date().toISOString().slice(0, 10);

    var baseFilter = "?filter=record_date:lte:" + today;
    var addtionalFilter = "&page%5Bnumber%5D=1&page%5Bsize%5D=5000";

    var iCurrentUrl = 0;
    var iCurrentEndpoint = 0;

    JsonDataReceieved.push([]);
    callUrlAPI_1(APIBaseURLList[iCurrentUrl] + APIEndPoints[iCurrentUrl][iCurrentEndpoint], baseFilter, addtionalFilter);

    loadpage("1");

    console.dir(JsonDataReceieved);
}

function callUrlAPI_1(url, filter, addtionalFilter){
    fetch(url + filter + addtionalFilter)
    .then(response => {
    if (!response.ok) throw new Error('Network response was not ok');
    return response.json();
    })
    .then(data => {AppendDataObject(url, filter, data, 0);})
    .catch(error => console.error('Error:', error));
}

function AppendDataObject(url, filter, jsonData, dataNumber){
    JsonDataReceieved[dataNumber].push(...jsonData.data);

    if(jsonData.links.next != null){
        callUrlAPI_1(url, filter, jsonData.links.next);
    }
    else{
        $('#pageLoader').hide();
    }
}

function loadpage(page){
    $(".sidebarlink").removeClass('active');
    $(".sidebarlink").addClass('text-white');
    $("#side_" + page).addClass('active');

    if(page == "1"){//home
        renderHome();
    }
    else if(page == "2"){//dashboard
        renderDashboard();
    }
}

function renderHome(){
    $('#main').html('Home');
}

function renderDashboard(){
    AccountType = [...new Set(JsonDataReceieved[0].map(item => item.account_type))];
    const totalOpenSum = JsonDataReceieved[0].reduce((sum, item) => sum + (Number(item.open_today_bal) || 0), 0);
    const totalCloseSum = JsonDataReceieved[0].reduce((sum, item) => sum + (Number(item.close_today_bal) || 0), 0);

    var html = 
        '<div class="row g-0 p-2">' +
        '   <div class="col-12 p-0">' +
        '       <label><h1>Dashboard</h1></label>' +
        '       <br>' +
        '       <label><h6>Data from fiscaldata.treasury.gov</h6></label>' +
        '   </div>' +
        '</div>' +

        '<div class="row g-0 p-2">' +
        '   <div class="col p-2">' +
        '       <div class="card h-100">' +
        '           <div class="card-body">' +
        '               <h5 class="card-title">Account Types</h5>' +
        '               <p class="card-text">' + AccountType.length + '</p>' +
        '           </div>' +
        '       </div>' +
        '   </div>' +
        '   <div class="col p-2">' +
        '       <div class="card h-100">' +
        '           <div class="card-body">' +
        '               <h5 class="card-title">Total Open Balance</h5>' +
        '               <p class="card-text">' + totalOpenSum + '</p>' +
        '           </div>' +
        '       </div>' +
        '   </div>' +
        '   <div class="col p-2">' +
        '       <div class="card h-100">' +
        '           <div class="card-body">' +
        '               <h5 class="card-title">Total Close Balance</h5>' +
        '               <p class="card-text">' + totalCloseSum + '</p>' +
        '           </div>' +
        '       </div>' +
        '   </div>' +
        '   <div class="col p-2">' +
        '       <div class="card h-100">' +
        '           <div class="card-body">' +
        '               <h5 class="card-title">Total Withdrawn</h5>' +
        '               <p class="card-text">' + (totalOpenSum - totalCloseSum) + '</p>' +
        '           </div>' +
        '       </div>' +
        '   </div>' +
        '</div>';

    var html_charts = '';

    for(var i = 0; i < AccountType.length; i += 2){
        html_charts += 
            '<div class="row g-0 p-2">' +
            '   <div class="col-6 p-2 position-relative">' +
            '       <canvas id="chart' + i + '"></canvas>' +
            '   </div>' +
            '   <div class="col-6 p-0 position-relative">' +
            '       <canvas id="chart' + (i + 1) + '"></canvas>' +
            '   </div>' +
            '</div>';
    }

    html += html_charts;

    var script = '';

    $('#main').html(html + script);

    createCharts();
}

function createCharts(){
    const distinctYears = [...new Set(JsonDataReceieved[0].map(item => item.record_calendar_year))];

    for(var i = 0; i < AccountType.length; i++){
        const ctx = document.getElementById('chart' + i);

        var accountData = JsonDataReceieved[0].filter(item => item.account_type == AccountType[i]);

        var chartLabel = [];
        var chartData1 = [];
        var chartData2 = [];

        for(var j = 0; j < accountData.length; j++){
            chartLabel.push(accountData[j].record_date);

            chartData1.push(!isNaN(Number(accountData[j].open_today_bal)) ? Number(accountData[j].open_today_bal) : 0);
            chartData2.push(!isNaN(Number(accountData[j].close_today_bal)) ? Number(accountData[j].close_today_bal) : 0);
        }

        var chartData = {labels: chartLabel, datasets:[]};

        chartData.datasets.push({
            label: AccountType[i] + ' - Open Balance',
            data: chartData1
        })

        chartData.datasets.push({
            label: AccountType[i] + ' - Close Balance',
            data: chartData2
        })

        console.dir(accountData);

        new Chart(ctx, {
            type: 'line',
            data: chartData,
            options: {
                maintainAspectRatio: false,
                responsive: true,
                scales: {
                y: {
                    beginAtZero: true
                }
                },
                
            }
        });
    }
}