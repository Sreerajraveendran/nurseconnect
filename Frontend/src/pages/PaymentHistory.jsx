import React from 'react'
import { usePayment, useUserdata } from '../Zustand/zustanditems'
import { useEffect } from 'react'
import PayHistoryCard from '../components/PayHistoryCard'

const PaymentHistory = () => {
    const { payments, getpaymentHistory } = usePayment()
    useEffect(() => {
        getpaymentHistory()
    }, [getpaymentHistory])
    console.log(payments)
    const user = useUserdata(state => state.user)
    console.log(user)
    const myPaymentHistory = payments.filter(pay => pay.user._id === user._id)
        .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))

    return (
        <div className="">
            {
                myPaymentHistory.length === 0 ? (
                    <div className="text-center text-gray-500 text-lg font-medium mt-16">
                        No history of payments
                    </div>
                ) : (
                    myPaymentHistory.map((pay, idx) => (
                        <PayHistoryCard key={pay._id} pay={pay} />
                    ))
                )
            }
        </div>

    )
}

export default PaymentHistory