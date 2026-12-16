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
    renderDynamicManager();
}


// ==============================
// 06 · 动态建仓与减仓管理
// ==============================

let dynamicPlanKey = "";
let dynamicTrades = [];
let closeReboundPercent = 3; // 默认反弹/回落 3%

function getDynamicPlan() {
    const isLong = document.getElementById("direction").value === "long";
    const capital = Number(document.getElementById("capital").value);
    const rate = Number(document.getElementById("rate").value);
    const entry = Number(document.getElementById("entry").value);
    const margin = Number(document.getElementById("margin").value);
    const leverage = Number(document.getElementById("leverage").value);
    const batches = Number(document.getElementById("batches").value);
    const drop = Number(document.getElementById("drop").value) / 100;

    if (![capital, rate, entry, margin, leverage, batches, drop].every(Number.isFinite) ||
        capital <= 0 || rate <= 0 || entry <= 0 ||
        margin <= 0 || leverage <= 0 ||
        batches < 1 || drop <= 0 || drop >= 1) {
        return null;
    }

    const step = isLong ? (1 - drop) : (1 + drop);
    const perMargin = margin / batches;
    const perPosition = perMargin * leverage;

    const trades = [];

    for (let i = 0; i < batches; i++) {
        const price = entry * Math.pow(step, i);
        const qty = perPosition / price;

        trades.push({
            index: i + 1,
            plannedPrice: price,
            qty: qty,
            notional: perPosition,
            usedMargin: perMargin,
            closeTrigger: null,
            status: "pending",
            actualEntry: null,
            actualExit: null,
            realizedPnl: 0
        });
    }

    return {
        isLong,
        capital,
        rate,
        wallet: capital / rate,
        trades,
        signature: [
            isLong, capital, rate, entry,
            margin, leverage, batches, drop
        ].join("|")
    };
}


// 根据方向计算目标平仓价格
function getCloseTarget(entryPrice, isLong) {
    const rebound = closeReboundPercent / 100;

    return isLong
        ? entryPrice * (1 + rebound)
        : entryPrice * (1 - rebound);
}


// 修改反弹/回落百分比
function updateDynamicCloseRebound(value) {
    const v = Number(value);

    if (!Number.isFinite(v) || v <= 0 || v >= 100) {
        alert("请输入大于0且小于100的百分比");
        renderDynamicManager();
        return;
    }

    closeReboundPercent = v;
    renderDynamicManager();
}


function moneyText(value) {
    return `${value >= 0 ? "+" : ""}${value.toFixed(2)}U`;
}


// ==============================
// 动态管理器渲染
// ==============================

function renderDynamicManager() {
    const host = document.getElementById("dynamicManager");
    if (!host) return;

    const plan = getDynamicPlan();

    if (!plan) {
        host.innerHTML = '<p class="warning">请先检查建仓参数。</p>';
        return;
    }

    // 建仓计划发生变化时，重新初始化
    if (dynamicPlanKey !== plan.signature ||
        dynamicTrades.length !== plan.trades.length) {

        dynamicPlanKey = plan.signature;
        dynamicTrades = plan.trades.map(t => ({ ...t }));
    }

    const openTrades = dynamicTrades.filter(t => t.status === "open");
    const closedTrades = dynamicTrades.filter(t => t.status === "closed");

    // 已实现盈亏
    const realizedPnl = closedTrades.reduce(
        (sum, t) => sum + t.realizedPnl, 0
);

    // 当前占用保证金
    const usedMargin = openTrades.reduce(
        (sum, t) => sum + t.usedMargin, 0
);

    // 当前持仓数量
    const totalOpenQty = openTrades.reduce(
        (sum, t) => sum + t.qty, 0
);

    // 以建仓价估算持仓名义价值
    const openNotional = openTrades.reduce(
        (sum, t) => sum + t.actualEntry * t.qty, 0
);

    // 账户权益：初始余额 + 已实现盈亏
    const equity = plan.wallet + realizedPnl;

    // 可用余额
    const availableBalance = equity - usedMargin;

    // 按建仓价估算实际杠杆
    const actualLeverage = equity > 0
        ? openNotional / equity
        : 0;

    // 仓位杠杆 = 持仓名义价值 ÷ 占用保证金
    const positionLeverage = usedMargin > 0
        ? openNotional / usedMargin
        : 0;

    const reboundLabel = plan.isLong
        ? "反弹平仓幅度（%）"
        : "回落平仓幅度（%）";

    const htmlStart = `
        <div class="dynamic-price-row">
            <label for="closeRebound">${reboundLabel}</label>
            <input
                id="closeRebound"
                type="number"
                min="0.01"
                max="99.99"
                step="0.1"
                value="${closeReboundPercent}"
                onchange="updateDynamicCloseRebound(this.value)"
            >
        </div>

        <div class="dynamic-account-grid">

            <div>
                <span>账户权益（已实现口径）</span>
                <strong>${equity.toFixed(2)}U</strong>
            </div>

            <div>
                <span>剩余可用余额</span>
                <strong>${availableBalance.toFixed(2)}U</strong>
            </div>

            <div>
                <span>当前持仓数量</span>
                <strong>${totalOpenQty.toFixed(5)}</strong>
            </div>

            <div>
                <span>仓位杠杆（保证金口径）</span>
                <strong>${positionLeverage.toFixed(2)}倍</strong>
            </div>

            <div>
                <span>账户实际杠杆（全仓口径）</span>
                <strong>${actualLeverage.toFixed(2)}倍</strong>
            </div>

            <div>
                <span>已实现盈亏</span>
                <strong class="${realizedPnl >= 0 ? "positive" : "negative"}">
                    ${moneyText(realizedPnl)}
                </strong>
            </div>

            <div>
                <span>当前占用保证金</span>
                <strong>${usedMargin.toFixed(2)}U</strong>
            </div>

        </div>

        <div class="dynamic-trade-list">
    `;

    let html = htmlStart;

    dynamicTrades.forEach(trade => {
        const statusText = trade.status === "pending"
            ? "尚未触发"
            : trade.status === "open"
                ? "持仓中"
                : "已平仓";

    const statusClass = trade.status;

    // 尚未建仓：按照计划建仓价预估目标价
    const targetPrice = trade.status === "pending"
        ? getCloseTarget(trade.plannedPrice, plan.isLong)
        : trade.closeTrigger;

    // 当前持仓占比
    const currentShare = trade.status === "open" && totalOpenQty > 0
        ? trade.qty / totalOpenQty * 100
        : 0;

    // 到达目标价时预计获得的盈亏
    const targetPnl = trade.status === "closed"
        ? trade.realizedPnl
        : plan.isLong
            ? (targetPrice - (trade.actualEntry || trade.plannedPrice)) * trade.qty
            : ((trade.actualEntry || trade.plannedPrice) - targetPrice) * trade.qty;

    let detailRows = `
            <div class="dynamic-detail-row">
                <span>计划建仓价格</span>
                <strong>${trade.plannedPrice.toFixed(2)}</strong>
            </div>
        `;

    if (trade.status === "pending") {
        detailRows += `
                <div class="dynamic-detail-row">
                    <span>预计平仓目标价</span>
                    <strong>${targetPrice.toFixed(2)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>计划持仓数量</span>
                    <strong>${trade.qty.toFixed(5)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>目标价预计盈亏</span>
                    <strong class="${targetPnl >= 0 ? "positive" : "negative"}">
                        ${moneyText(targetPnl)}
                    </strong>
                </div>
            `;
    }

    if (trade.status === "open") {
        detailRows += `
                <div class="dynamic-detail-row">
                    <span>实际建仓价格</span>
                    <strong>${trade.actualEntry.toFixed(2)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>持仓数量</span>
                    <strong>${trade.qty.toFixed(5)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>目标平仓价格</span>
                    <strong>${trade.closeTrigger.toFixed(2)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>占当前总仓位</span>
                    <strong>${currentShare.toFixed(2)}%</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>目标价预计盈亏</span>
                    <strong class="${targetPnl >= 0 ? "positive" : "negative"}">
                        ${moneyText(targetPnl)}
                    </strong>
                </div>
            `;
    }

    if (trade.status === "closed") {
        detailRows += `
                <div class="dynamic-detail-row">
                    <span>实际建仓价格</span>
                    <strong>${trade.actualEntry.toFixed(2)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>实际平仓价格</span>
                    <strong>${trade.actualExit.toFixed(2)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>平仓数量</span>
                    <strong>${trade.qty.toFixed(5)}</strong>
                </div>

                <div class="dynamic-detail-row">
                    <span>已实现盈亏</span>
                    <strong class="${trade.realizedPnl >= 0 ? "positive" : "negative"}">
                        ${moneyText(trade.realizedPnl)}
                    </strong>
                </div>
            `;
    }

    let actionButton = "";

    if (trade.status === "pending") {
        actionButton = `
                <button
                    class="dynamic-action-btn"
                    onclick="confirmDynamicEntry(${trade.index - 1})"
                >
                    确认已建仓
                </button>
            `;
    } else if (trade.status === "open") {
        actionButton = `
                <button
                    class="dynamic-action-btn close-btn"
                    onclick="confirmDynamicClose(${trade.index - 1})"
                >
                    确认已平仓
                </button>
            `;
    } else {
        actionButton = `
                <button class="dynamic-action-btn done-btn" disabled>
                    已完成
                </button>
            `;
    }

    html += `
            <article class="dynamic-trade-card">

                <div class="dynamic-card-heading">
                    <h3>第${trade.index}笔</h3>
                    <span class="dynamic-status ${statusClass}">
                        ${statusText}
                    </span>
                </div>

                ${detailRows}

                <div class="dynamic-card-action">
                    ${actionButton}
                </div>

            </article>
        `;
});

    html += `
        </div>

        <p class="dynamic-note">
            做多按建仓价上涨设定幅度计算目标价；做空按建仓价下跌设定幅度计算目标价。
            点击确认平仓后，按该笔目标价记录盈亏。
            本模块不再使用当前市场价格，目标价盈亏为预估值，不代表实际成交。
            未计手续费、资金费率。账户权益和杠杆按已实现盈亏及建仓价估算。
        </p>
    `;

    host.innerHTML = html;
}


// ==============================
// 确认建仓
// ==============================

function confirmDynamicEntry(index) {
    const plan = getDynamicPlan();
    const trade = dynamicTrades[index];

    if (!plan || !trade || trade.status !== "pending") {
        return;
    }

    trade.status = "open";

    // 当前版本按计划建仓价记录
    trade.actualEntry = trade.plannedPrice;

    // 建仓时锁定该笔平仓目标价
    trade.closeTrigger = getCloseTarget(
        trade.actualEntry,
        plan.isLong
    );

    renderDynamicManager();
}


// ==============================
// 确认平仓
// ==============================

function confirmDynamicClose(index) {
    const plan = getDynamicPlan();
    const trade = dynamicTrades[index];

    if (!plan || !trade || trade.status !== "open") {
        return;
    }

    // 按该笔自己的目标平仓价记录
    trade.actualExit = trade.closeTrigger;

    // 计算该笔已实现盈亏
    trade.realizedPnl = plan.isLong
        ? (trade.actualExit - trade.actualEntry) * trade.qty
        : (trade.actualEntry - trade.actualExit) * trade.qty;

    trade.status = "closed";

    renderDynamicManager();
}


// ==============================
// 01 · 账户设置 / 02 · 建仓计划：浏览器自动保存
// 仅保存这两个模块的输入项，不保存动态建仓/平仓记录。
// ==============================

const SETTINGS_STORAGE_KEY = "qianye_batch_calculator_settings_v1";

const SETTINGS_FIELD_IDS = [
    "capital",
    "rate",
    "direction",
    "entry",
    "margin",
    "leverage",
    "batches",
    "drop",
    "mmr",
    "tp"
];

// 从浏览器读取上次保存的设置；首次访问时保留 HTML 默认值。
function loadSavedSettings() {
    try {
        const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
        if (!saved) return;

        const settings = JSON.parse(saved);
        if (!settings || typeof settings !== "object") return;

        SETTINGS_FIELD_IDS.forEach(id => {
            const field = document.getElementById(id);
        if (!field || !Object.prototype.hasOwnProperty.call(settings, id)) return;

        const value = settings[id];
        if (typeof value !== "string" && typeof value !== "number") return;

        // select 只接受页面中实际存在的选项值。
        if (field.tagName === "SELECT") {
            const hasOption = Array.from(field.options).some(
                option => option.value === String(value)
        );
            if (hasOption) field.value = String(value);
        } else {
            field.value = String(value);
        }
    });
    } catch (error) {
        console.warn("读取本地设置失败，继续使用默认值。", error);
    }
}

// 保存 01、02 模块的全部输入项。
function saveSettings() {
    const settings = {};

    SETTINGS_FIELD_IDS.forEach(id => {
        const field = document.getElementById(id);
    if (field) settings[id] = field.value;
});

    try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
        console.warn("保存本地设置失败。", error);
    }
}



// 页面加载后，为两个模块的输入项绑定自动保存。
function initSettingsPersistence() {
    SETTINGS_FIELD_IDS.forEach(id => {
        const field = document.getElementById(id);
    if (!field) return;

    field.addEventListener("input", saveSettings);
    field.addEventListener("change", saveSettings);
});
}

// 先恢复设置，再按恢复后的参数初始化计算器。
loadSavedSettings();
initSettingsPersistence();

// 页面初始化
calculate();
