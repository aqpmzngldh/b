
* {
    box-sizing: border-box;
}

body {
    margin: 0;
    padding: 25px 15px;
    background: #10141c;
    color: #e5eaf3;
    font-family: Arial, "Microsoft YaHei", sans-serif;
}

.container {
    max-width: 900px;
    margin: auto;
}

header {
    margin-bottom: 25px;
}

header h1 {
    font-size: 26px;
    margin-bottom: 8px;
}

header p {
    color: #7f8da3;
    font-size: 11px;
    letter-spacing: 2px;
}

.panel {
    background: #1a202c;
    border: 1px solid #2b3443;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 18px;
}

.panel h2 {
    font-size: 16px;
    margin: 0 0 20px;
}

.form-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 18px;
}

label {
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 13px;
    color: #aab5c5;
}

input, select {
    width: 100%;
    padding: 12px;
    background: #101722;
    border: 1px solid #354155;
    border-radius: 7px;
    color: white;
    font-size: 15px;
    outline: none;
}

input:focus, select:focus {
    border-color: #4389e8;
}

button {
    width: 100%;
    margin-top: 22px;
    padding: 14px;
    background: #2675db;
    border: none;
    border-radius: 8px;
    color: white;
    font-size: 15px;
    cursor: pointer;
}

button:hover {
    background: #3989f0;
}

.result-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
}

.result-grid div {
    padding: 15px;
    background: #111925;
    border-radius: 8px;
    color: #9ba8ba;
    font-size: 12px;
}

.result-grid strong {
    display: block;
    margin-top: 10px;
    color: white;
    font-size: 21px;
}

.warning {
    color: #e6ad52;
    font-size: 12px;
    line-height: 1.7;
    margin-top: 18px;
}

table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
    white-space: nowrap;
}

th, td {
    padding: 13px 9px;
    text-align: center;
    border-bottom: 1px solid #303b4c;
}

th {
    color: #8d9cb1;
    font-weight: normal;
}

.positive {
    color: #20c997;
}

.negative {
    color: #ff6577;
}

@media (max-width: 550px) {
    .form-grid {
        grid-template-columns: 1fr;
    }

    .panel {
        padding: 15px;
    }

    .result-grid strong {
        font-size: 17px;
    }

    table {
        font-size: 11px;
    }


    /* ==============================
       手机端适配优化
       03 分批建仓：卡片布局
       05 极端行情：独立横向滚动
    ============================== */

    /* 压力测试表格独立滚动 */
    .stress-scroll {
        width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        border-radius: 8px;
    }

    .stress-table {
        min-width: 650px;
    }

    /* 手机端 */
    @media (max-width: 550px) {

        /* 页面避免横向溢出 */
        body {
            padding: 16px 10px;
            overflow-x: hidden;
        }

        .container {
            width: 100%;
            max-width: 100%;
        }

        .panel {
            padding: 14px;
            overflow: hidden;
        }

        /* 03 分批建仓明细转为卡片 */
        .orders-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 0;
            white-space: normal;
        }

        .orders-table tr:first-child {
            display: none;
        }

        .orders-table tr:not(:first-child) {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0 12px;
            padding: 8px 12px;
            margin-bottom: 12px;
            background: #111925;
            border: 1px solid #303b4c;
            border-radius: 10px;
        }

        .orders-table td {
            display: flex;
            flex-direction: column;
            justify-content: center;
            min-width: 0;
            padding: 12px 2px;
            text-align: left;
            border-bottom: 1px solid #283447;
            font-size: 13px;
            overflow-wrap: anywhere;
        }

        .orders-table td::before {
            content: attr(data-label);
            margin-bottom: 7px;
            color: #8191a8;
            font-size: 11px;
        }

        .orders-table td:first-child {
            grid-column: 1 / -1;
            color: #69c5ff;
            font-size: 15px;
            font-weight: bold;
        }

        .orders-table td:last-child,
        .orders-table td:nth-last-child(2) {
            border-bottom: none;
        }

        /* 05 极端行情压力测试 */
        .stress-scroll {
            overflow-x: auto;
            overflow-y: hidden;
            border: 1px solid #303b4c;
            border-radius: 8px;
        }

        .stress-table {
            min-width: 650px;
            width: 650px;
            font-size: 12px;
        }

        .stress-table th,
        .stress-table td {
            padding: 12px 10px;
            white-space: nowrap;
        }

        /* 滚动提示 */
        .stress-scroll::after {
            content: "← 左右滑动查看更多数据 →";
            display: block;
            padding: 8px;
            color: #8191a8;
            font-size: 11px;
            text-align: center;
            background: #111925;
        }

        /* 结果卡片适应小屏幕 */
        .result-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
        }

        .result-grid div {
            min-width: 0;
            padding: 12px 10px;
            overflow-wrap: anywhere;
        }

        .result-grid strong {
            font-size: 17px;
        }
    }

}


/* ==============================
   06 · 动态建仓与减仓管理
   新增样式，不覆盖 01–05 原有布局
============================== */
.dynamic-price-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(140px, 220px);
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    color: #aab5c5;
    font-size: 13px;
}

.dynamic-price-row input {
    width: 100%;
    min-width: 0;
    padding: 11px 12px;
    background: #101722;
    border: 1px solid #354155;
    border-radius: 7px;
    color: white;
    font-size: 15px;
}

.dynamic-account-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 16px;
}

.dynamic-account-grid > div {
    min-width: 0;
    padding: 13px;
    background: #111925;
    border: 1px solid #283447;
    border-radius: 8px;
}

.dynamic-account-grid span {
    display: block;
    color: #8d9cb1;
    font-size: 11px;
    line-height: 1.5;
}

.dynamic-account-grid strong {
    display: block;
    margin-top: 7px;
    color: #f2f5fa;
    font-size: 17px;
    overflow-wrap: anywhere;
}

.dynamic-trade-list {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
}

.dynamic-trade-card {
    min-width: 0;
    padding: 15px;
    background: #111925;
    border: 1px solid #303b4c;
    border-radius: 10px;
}

.dynamic-card-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
}

.dynamic-card-heading h3 {
    margin: 0;
    color: #69c5ff;
    font-size: 16px;
}

.dynamic-status {
    flex: 0 0 auto;
    padding: 5px 9px;
    border-radius: 20px;
    font-size: 11px;
}

.dynamic-status.pending {
    color: #e6ad52;
    background: rgba(230, 173, 82, 0.12);
}

.dynamic-status.open {
    color: #20c997;
    background: rgba(32, 201, 151, 0.12);
}

.dynamic-status.closed {
    color: #8fa0b8;
    background: rgba(143, 160, 184, 0.12);
}

.dynamic-detail-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 12px;
    padding: 9px 0;
    border-bottom: 1px solid #283447;
    font-size: 12px;
}

.dynamic-detail-row span {
    color: #8d9cb1;
}

.dynamic-detail-row strong {
    color: #e5eaf3;
    text-align: right;
    overflow-wrap: anywhere;
}

.dynamic-card-action {
    margin-top: 12px;
}

.dynamic-action-btn {
    width: 100%;
    margin: 0;
    padding: 11px;
    background: #2675db;
    border: none;
    border-radius: 7px;
    color: white;
    font-size: 13px;
    cursor: pointer;
}

.dynamic-action-btn:hover {
    background: #3989f0;
}

.dynamic-action-btn.close-btn {
    background: #a65a38;
}

.dynamic-action-btn.close-btn:hover {
    background: #c16b43;
}

.dynamic-action-btn.done-btn,
.dynamic-action-btn:disabled {
    background: #354155;
    color: #aab5c5;
    cursor: not-allowed;
}

.dynamic-note {
    margin: 14px 0 0;
    color: #8191a8;
    font-size: 11px;
    line-height: 1.7;
}

@media (max-width: 650px) {
    .dynamic-account-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
    }

    .dynamic-trade-list {
        grid-template-columns: 1fr;
    }

    .dynamic-account-grid > div {
        padding: 11px;
    }

    .dynamic-account-grid strong {
        font-size: 16px;
    }
}

@media (max-width: 380px) {
    .dynamic-price-row {
        grid-template-columns: 1fr;
        gap: 7px;
    }
}

