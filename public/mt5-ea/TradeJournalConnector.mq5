//+------------------------------------------------------------------+
//|                                        TradeJournalConnector.mq5 |
//|                                  Copyright 2024, Your Company    |
//|                                             https://www.mql5.com |
//+------------------------------------------------------------------+
#property copyright "Copyright 2024, Your Company"
#property link      "https://www.mql5.com"
#property version   "1.00"
#property description "Expert Advisor to sync trades with Trade Journal web application"

//--- Input parameters
input string ServerHost = "localhost";      // Web server host
input int    ServerPort = 8080;             // Web server port
input bool   AutoSync = true;               // Enable automatic sync
input int    SyncInterval = 300;            // Sync interval in seconds (5 minutes)

//--- Global variables
datetime lastSyncTime = 0;
int socketHandle = INVALID_HANDLE;

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   Print("TradeJournalConnector EA initialized");
   Print("Server: ", ServerHost, ":", ServerPort);
   Print("Auto sync: ", AutoSync ? "Enabled" : "Disabled");
   
   if(AutoSync)
   {
      Print("Sync interval: ", SyncInterval, " seconds");
   }
   
   // Initial sync
   SyncTrades();
   
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   if(socketHandle != INVALID_HANDLE)
   {
      SocketClose(socketHandle);
   }
   Print("TradeJournalConnector EA deinitialized");
}

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
{
   if(!AutoSync) return;
   
   datetime currentTime = TimeCurrent();
   if(currentTime - lastSyncTime >= SyncInterval)
   {
      SyncTrades();
      lastSyncTime = currentTime;
   }
}

//+------------------------------------------------------------------+
//| Trade transaction function                                       |
//+------------------------------------------------------------------+
void OnTradeTransaction(const MqlTradeTransaction& trans,
                       const MqlTradeRequest& request,
                       const MqlTradeResult& result)
{
   // Sync immediately when a trade is executed
   if(trans.type == TRADE_TRANSACTION_DEAL_ADD)
   {
      Print("New deal detected, syncing trades...");
      SyncTrades();
   }
}

//+------------------------------------------------------------------+
//| Sync trades with web application                                 |
//+------------------------------------------------------------------+
void SyncTrades()
{
   Print("Starting trade sync...");
   
   // Get account information
   string accountInfo = GetAccountInfo();
   
   // Get current positions
   string positions = GetPositions();
   
   // Get trade history
   string history = GetTradeHistory();
   
   // Prepare JSON data
   string jsonData = "{";
   jsonData += "\"account\":" + accountInfo + ",";
   jsonData += "\"positions\":" + positions + ",";
   jsonData += "\"history\":" + history;
   jsonData += "}";
   
   // Send data to web application
   SendDataToServer(jsonData);
   
   Print("Trade sync completed");
}

//+------------------------------------------------------------------+
//| Get account information as JSON                                  |
//+------------------------------------------------------------------+
string GetAccountInfo()
{
   string json = "{";
   json += "\"login\":" + IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN)) + ",";
   json += "\"server\":\"" + AccountInfoString(ACCOUNT_SERVER) + "\",";
   json += "\"name\":\"" + AccountInfoString(ACCOUNT_NAME) + "\",";
   json += "\"company\":\"" + AccountInfoString(ACCOUNT_COMPANY) + "\",";
   json += "\"currency\":\"" + AccountInfoString(ACCOUNT_CURRENCY) + "\",";
   json += "\"balance\":" + DoubleToString(AccountInfoDouble(ACCOUNT_BALANCE), 2) + ",";
   json += "\"equity\":" + DoubleToString(AccountInfoDouble(ACCOUNT_EQUITY), 2) + ",";
   json += "\"margin\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN), 2) + ",";
   json += "\"freeMargin\":" + DoubleToString(AccountInfoDouble(ACCOUNT_FREEMARGIN), 2) + ",";
   json += "\"marginLevel\":" + DoubleToString(AccountInfoDouble(ACCOUNT_MARGIN_LEVEL), 2) + ",";
   json += "\"connected\":true";
   json += "}";
   
   return json;
}

//+------------------------------------------------------------------+
//| Get current positions as JSON                                    |
//+------------------------------------------------------------------+
string GetPositions()
{
   string json = "[";
   int total = PositionsTotal();
   
   for(int i = 0; i < total; i++)
   {
      if(PositionSelectByIndex(i))
      {
         if(i > 0) json += ",";
         
         json += "{";
         json += "\"ticket\":" + IntegerToString(PositionGetInteger(POSITION_TICKET)) + ",";
         json += "\"symbol\":\"" + PositionGetString(POSITION_SYMBOL) + "\",";
         json += "\"type\":\"" + (PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY ? "buy" : "sell") + "\",";
         json += "\"volume\":" + DoubleToString(PositionGetDouble(POSITION_VOLUME), 2) + ",";
         json += "\"openPrice\":" + DoubleToString(PositionGetDouble(POSITION_PRICE_OPEN), 5) + ",";
         json += "\"currentPrice\":" + DoubleToString(PositionGetDouble(POSITION_PRICE_CURRENT), 5) + ",";
         json += "\"sl\":" + DoubleToString(PositionGetDouble(POSITION_SL), 5) + ",";
         json += "\"tp\":" + DoubleToString(PositionGetDouble(POSITION_TP), 5) + ",";
         json += "\"profit\":" + DoubleToString(PositionGetDouble(POSITION_PROFIT), 2) + ",";
         json += "\"swap\":" + DoubleToString(PositionGetDouble(POSITION_SWAP), 2) + ",";
         json += "\"openTime\":\"" + TimeToString(PositionGetInteger(POSITION_TIME), TIME_DATE|TIME_SECONDS) + "\",";
         json += "\"comment\":\"" + PositionGetString(POSITION_COMMENT) + "\"";
         json += "}";
      }
   }
   
   json += "]";
   return json;
}

//+------------------------------------------------------------------+
//| Get trade history as JSON                                        |
//+------------------------------------------------------------------+
string GetTradeHistory()
{
   string json = "[";
   
   // Get history for the last 1825 days (5 years)
   datetime from = TimeCurrent() - (1825 * 24 * 3600);
   datetime to = TimeCurrent();
   
   if(HistorySelect(from, to))
   {
      int total = HistoryDealsTotal();
      int count = 0;
      
      for(int i = 0; i < total; i++)
      {
         ulong ticket = HistoryDealGetTicket(i);
         if(ticket > 0)
         {
            if(count > 0) json += ",";
            
            json += "{";
            json += "\"ticket\":" + IntegerToString(ticket) + ",";
            json += "\"order\":" + IntegerToString(HistoryDealGetInteger(ticket, DEAL_ORDER)) + ",";
            json += "\"symbol\":\"" + HistoryDealGetString(ticket, DEAL_SYMBOL) + "\",";
            json += "\"type\":\"" + (HistoryDealGetInteger(ticket, DEAL_TYPE) == DEAL_TYPE_BUY ? "buy" : "sell") + "\",";
            json += "\"volume\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_VOLUME), 2) + ",";
            json += "\"price\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_PRICE), 5) + ",";
            json += "\"commission\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_COMMISSION), 2) + ",";
            json += "\"swap\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_SWAP), 2) + ",";
            json += "\"profit\":" + DoubleToString(HistoryDealGetDouble(ticket, DEAL_PROFIT), 2) + ",";
            json += "\"time\":\"" + TimeToString(HistoryDealGetInteger(ticket, DEAL_TIME), TIME_DATE|TIME_SECONDS) + "\",";
            json += "\"comment\":\"" + HistoryDealGetString(ticket, DEAL_COMMENT) + "\",";
            json += "\"entry\":\"" + (HistoryDealGetInteger(ticket, DEAL_ENTRY) == DEAL_ENTRY_IN ? "in" : "out") + "\"";
            json += "}";
            
            count++;
         }
      }
   }
   
   json += "]";
   return json;
}

//+------------------------------------------------------------------+
//| Send data to web server                                          |
//+------------------------------------------------------------------+
void SendDataToServer(string data)
{
   // For demonstration purposes, we'll just print the data
   // In a real implementation, you would send this via HTTP POST
   // or WebSocket to your web application
   
   Print("=== TRADE DATA ===");
   Print(data);
   Print("=== END DATA ===");
   
   // You can implement actual HTTP/WebSocket communication here
   // using MQL5's WebRequest() function or socket functions
}
