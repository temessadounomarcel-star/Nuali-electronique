package com.nuali.exception;

import com.nuali.dto.CartDtos.StockProblem;
import java.util.List;
import org.springframework.http.HttpStatus;

/** Stock insuffisant pour une ou plusieurs lignes du panier (409, détail par ligne). */
public class StockInsuffisantException extends ApiException {
    private final transient List<StockProblem> problemes;

    public StockInsuffisantException(List<StockProblem> problemes) {
        super(HttpStatus.CONFLICT, "STOCK_INSUFFISANT", "Stock insuffisant pour certains articles.");
        this.problemes = List.copyOf(problemes);
    }

    public List<StockProblem> getProblemes() {
        return problemes;
    }
}
