function onDirectionChange() {
    const isLong = document.getElementById("direction").value === "long";
    document.getElementById("dropLabel").textContent =
        isLong ? "每次下跌补仓（%）" : "每次上涨补仓（%）";
    calculate();
}

// 强平价（简化全仓模型）
// 做多：wallet + qty*P - cost = qty*P*mmr  => P = (cost - wallet) / (qty*(1-mmr))
// 做空：wallet + cost - qty*P = qty*P*mmr  => P = (wallet + cost) / (qty*(1+mmr))
function calcLiquidation(isLong, wallet, cost, qty, mmr) {
    return isLong
        ? (cost - wallet) / (qty * (1 - mmr))
        : (wallet + cost) / (qty * (1 + mmr));
}

function fmtLiq(v) {
    return v > 0 ? v.toFixed(2) : "不会强平";
}

function calculate() {
    const isLong = document.getElementById("direction").value === "long";
    const capital = Number(document.getElementById("capital").value);
    const rate = Number(document.getElementById("rate").value);
    const entry = Number(document.getElementById("entry").value);
    const margin = Number(document.getElementById("margin").value);
    const leverage = Number(document.getElementById("leverage").value);
    const batches = Number(document.getElementById("batches").value);
    const drop = Number(document.getElementById("drop").value) / 100;
    const mmr = Number(document.getElementById("mmr").value) / 100;
    const tp = Number(document.getElementById("tp").value);

    if (![capital, rate, entry, margin, leverage, batches, drop, mmr]
        .every(Number.isFinite) ||
        capital <= 0 || rate <= 0 || entry <= 0 ||
        margin <= 0 || leverage <= 0 ||
        batches < 1 || drop <= 0 || drop >= 1 || mmr < 0 || mmr >= 1) {
        alert("请检查输入参数！");
        return;
    }

    const step = isLong ? (1 - drop) : (1 + drop);
    const wallet = capital / rate;
    const perMargin = margin / batches;
    const perPosition = perMargin * leverage;

    let totalQty = 0;
    let totalCost = 0;
    let html = `
<table class="orders-table">
    <tr>
        <th>次数</th>
        <th>${isLong ? "买入价格" : "卖出价格"}</th>
        <th>保证金</th>
        <th>持仓价值</th>
        <th>持仓数量</th>
        <th>累计均价</th>
        <th>该笔后强平价</th>
        <th>该笔后止盈</th>
    </tr>`;

    for (let i = 0; i < batches; i++) {
        const price = entry * Math.pow(step, i);
        const qty = perPosition / price;

        totalQty += qty;
        totalCost += perPosition;

        const avg = totalCost / totalQty;
        const liq = calcLiquidation(isLong, wallet, totalCost, totalQty, mmr);
        const tpPnl = isLong
            ? totalQty * tp - totalCost
            : totalCost - totalQty * tp;
        const tpText = tp > 0
            ? `${tpPnl >= 0 ? "+" : ""}${tpPnl.toFixed(2)}U`
            : "--";

        html += `
<tr>
    <td data-label="建仓次数">第${i + 1}笔</td>
    <td data-label="${isLong ? "买入价格" : "卖出价格"}">${price.toFixed(2)}</td>
    <td data-label="保证金">${perMargin.toFixed(2)}U</td>
    <td data-label="持仓价值">${perPosition.toFixed(2)}U</td>
    <td data-label="持仓数量">${qty.toFixed(5)}</td>
    <td data-label="累计均价">${avg.toFixed(2)}</td>
    <td data-label="该笔后强平价">${fmtLiq(liq)}</td>
    <td data-label="该笔后止盈" class="${tpPnl >= 0 ? "positive" : "negative"}">${tpText}</td>
</tr>`;
    }

    html += "</table>";
    document.getElementById("orders").innerHTML = html;

    const avgPrice = totalCost / totalQty;
    const accountLeverage = totalCost / wallet;
    const liquidation = calcLiquidation(isLong, wallet, totalCost, totalQty, mmr);

    document.getElementById("summary").innerHTML = `
        <div>持仓均价<strong>${avgPrice.toFixed(2)}</strong></div>
        <div>持仓数量<strong>${totalQty.toFixed(5)}</strong></div>
        <div>实际全仓杠杆<strong>${accountLeverage.toFixed(2)}倍</strong></div>
        <div>预计强平价格<strong>${fmtLiq(liquidation)}</strong></div>
    `;

    // 压力测试：从首次开仓价开始，按"补仓幅度"逐级推进，直到触及强平价。
    // 每个价位只计入已触发的批次（第k级价位 = 前k+1笔已成交）。
    const rows = [];
    const maxRows = 60;
    for (let k = 0; k < maxRows; k++) {
        const price = entry * Math.pow(step, k);
        const filled = Math.min(k + 1, batches);
        let q = 0;
        for (let i = 0; i < filled; i++) {
            q += perPosition / (entry * Math.pow(step, i));
        }
        const cost = filled * perPosition;
        const liq = calcLiquidation(isLong, wallet, cost, q, mmr);

        if (liq > 0 && (isLong ? price <= liq : price >= liq)) {
            rows.push({ price: liq, qty: q, cost, filled, isLiq: true });
            break;
        }
        if (!(liq > 0) && price < entry * 0.1) break;
        rows.push({ price, qty: q, cost, filled, isLiq: false });
    }

    let stressHTML = `
<div class="stress-scroll">
<table class="stress-table">
    <tr>
        <th>市场价格</th>
        <th>距首次开仓</th>
        
        <th>浮动盈亏</th>
        <th>账户权益</th>
        <th>维持保证金</th>
        <th>风险缓冲</th>
    </tr>`;

    rows.forEach(r => {
        const price = r.price;
        const pnl = isLong
            ? r.qty * price - r.cost
            : r.cost - r.qty * price;
        const equity = wallet + pnl;
        const maintenance = Math.max(0, r.qty * price * mmr);
        const buffer = equity - maintenance;
        const change = (price / entry - 1) * 100;

        stressHTML += `
        <tr>
            <td>${price.toFixed(2)}${r.isLiq ? "（强平价）" : ""}</td>
            <td>${change >= 0 ? "+" : ""}${change.toFixed(2)}%</td>
          
            <td class="${pnl >= 0 ? "positive" : "negative"}">
                ${pnl.toFixed(2)}U
            </td>
            <td>${equity.toFixed(2)}U</td>
            <td>${maintenance.toFixed(2)}U</td>
            <td class="${buffer >= 0 ? "positive" : "negative"}">
                ${buffer.toFixed(2)}U
            </td>
        </tr>`;
    });

    stressHTML += "</table></div>";
    document.getElementById("stress").innerHTML = stressHTML;
}

calculate();
