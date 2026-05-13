export interface ILowProfileCreate {
    ResponseCode: number;
    Description: string;
    LowProfileId?: string;
    Url?: string;
    UrlToPayPal?: string;
    UrlToBit?: string;
}

export interface ICardComPaymentEvent {
    ResponseCode:              number;
    Description:               string;
    TerminalNumber:            number;
    LowProfileId:              string;
    TranzactionId:             number;
    ReturnValue:               string;
    Operation:                 string;
    UIValues:                  UIValues;
    DocumentInfo:              DocumentInfo;
    TokenInfo:                 TokenInfo;
    SuspendedInfo:             SuspendedInfo;
    TranzactionInfo:           TranzactionInfo;
    ExternalPaymentVector:     string;
    Country:                   string;
    UTM:                       Utm;
    IssuerAuthCodeDescription: string;
}

export interface DocumentInfo {
    ResponseCode:         number;
    Description:          string;
    DocumentType:         string;
    DocumentNumber:       number;
    AccountId:            number;
    ForeignAccountNumber: string;
    SiteUniqueId:         string;
    DocumentUrl:          string;
}

export interface SuspendedInfo {
    SuspendedDealId: number;
}

export interface TokenInfo {
    Token:                   string;
    TokenExDate:             string;
    CardYear:                number;
    CardMonth:               number;
    TokenApprovalNumber:     string;
    CardOwnerIdentityNumber: string;
}

export interface TranzactionInfo {
    ResponseCode:              number;
    Description:               string;
    TranzactionId:             number;
    TerminalNumber:            number;
    Amount:                    number;
    CoinId:                    number;
    CouponNumber:              string;
    CreateDate:                Date;
    Last4CardDigits:           number;
    Last4CardDigitsString:     string;
    FirstCardDigits:           number;
    JParameter:                string;
    CardMonth:                 number;
    CardYear:                  number;
    ApprovalNumber:            string;
    FirstPaymentAmount:        number;
    ConstPaymentAmount:        number;
    NumberOfPayments:          number;
    CardInfo:                  string;
    CardOwnerName:             string;
    CardOwnerPhone:            string;
    CardOwnerEmail:            string;
    CardOwnerIdentityNumber:   string;
    Token:                     string;
    CardName:                  string;
    SapakMutav:                string;
    Uid:                       string;
    ConcentrationNumber:       string;
    DocumentNumber:            number;
    DocumentType:              string;
    Rrn:                       string;
    Brand:                     string;
    Acquire:                   string;
    Issuer:                    string;
    PaymentType:               string;
    CardNumberEntryMode:       string;
    DealType:                  string;
    IsRefund:                  boolean;
    DocumentUrl:               string;
    CustomFields:              CustomField[];
    IsAbroadCard:              boolean;
    IssuerAuthCodeDescription: string;
}

export interface CustomField {
    Id:    number;
    Value: string;
}

export interface UIValues {
    CardOwnerEmail:          string;
    CardOwnerName:           string;
    CardOwnerPhone:          string;
    CardOwnerIdentityNumber: string;
    NumOfPayments:           number;
    CardYear:                number;
    CardMonth:               number;
    CustomFields:            CustomField[];
    IsAbroadCard:            boolean;
}

export interface Utm {
    Source:   string;
    Medium:   string;
    Campaign: string;
    Content:  string;
    Term:     string;
}