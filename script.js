function calc(){

    // 清除之前提示
    document.getElementById('msg').textContent = '';
    // 清除旧计算结果
    document.getElementById('lev').textContent = '-';
    document.getElementById('explain').textContent = '';

    const entry = parseFloat(document.getElementById('entry').value);
    const stopPrice = parseFloat(document.getElementById('stopPrice').value);
    const m = parseFloat(document.getElementById('margin').value);
    const loss = parseFloat(document.getElementById('loss').value);

    if([entry, stopPrice, m, loss].some(isNaN)){
        document.getElementById('msg').textContent = '请填写完整';
        return;
    }

    const dir = document.querySelector('input[name=dir]:checked').value;


    // 计算止损百分比
    let pct;

    if(dir === 'long'){
        pct = (entry - stopPrice) / entry;
    }else{
        pct = (stopPrice - entry) / entry;
    }


    // 防止输入错误
    if(pct <= 0){
        document.getElementById('msg').textContent = '止损价格填写错误';
        return;
    }


    // 根据最大亏损计算仓位
    const position = loss / pct;


    // 计算杠杆
    const lev = position / m;


    // 只输出推荐杠杆
    const finalLev = Math.floor(lev);

    document.getElementById('lev').textContent =
        `${lev.toFixed(1)}倍（约等于${finalLev}倍）`;

    document.getElementById('explain').textContent =
        `使用当前推荐杠杆（${finalLev}倍），当价格到达止损价（${stopPrice.toFixed(2)}）时，预计亏损${loss}U`;

}